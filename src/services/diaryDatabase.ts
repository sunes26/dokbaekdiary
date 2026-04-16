import * as SQLite from 'expo-sqlite';
import { Paths, File, Directory } from 'expo-file-system';
import { Diary, WeeklyReport } from '../types';
import { EmotionKey } from '../constants/emotions';
import { toISODateString } from '../utils/date';
import { syncDiaryToFirestore, deleteDiaryFromFirestore, syncWeeklyReportToFirestore } from './firestoreSync';
import { getCurrentUserId } from './authService';
import { uploadDiaryAudio, deleteDiaryAudioFromStorage } from './audioStorageService';
import { logWarn } from '../utils/logger';
import { PAGINATION_CONFIG, SEARCH_CONFIG } from '../constants/config';

interface DiaryRow {
  id: number;
  date: string;
  text: string;
  emotions: string;
  primaryEmotion: string;
  intensity: number;
  audioUri: string | null;
  audioUris: string;
  questions: string;
  audioSyncStatus: string;
  createdAt: string;
}

interface WeeklyReportRow {
  id: number;
  weekStartDate: string;
  weekEndDate: string;
  data: string;
  createdAt: string;
}

type AudioSyncStatus = 'pending' | 'synced' | 'failed';

let db: SQLite.SQLiteDatabase | undefined;

function requireDb(): SQLite.SQLiteDatabase {
  if (!db) throw new Error('Database not initialized. Ensure initDatabase() was awaited before use.');
  return db;
}

function ensureAudioDir(): Directory {
  const audioDir = new Directory(Paths.document, 'audio');
  if (!audioDir.exists) {
    audioDir.create({ intermediates: true });
  }
  return audioDir;
}

export async function persistAudioFiles(tempUris: string[]): Promise<string[]> {
  const audioDir = ensureAudioDir();
  const persisted: string[] = [];
  for (const uri of tempUris) {
    // Decode before checking to catch URL-encoded traversal (e.g. %2e%2e)
    let decoded: string;
    try { decoded = decodeURIComponent(uri); } catch { decoded = uri; }
    if (decoded.includes('..') || uri.includes('..')) {
      logWarn('DiaryDB', 'Rejected path traversal in audio URI');
      continue;
    }
    const suffix = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const fileName = `recording_${suffix}.m4a`;
    const src = new File(uri);
    const dest = new File(audioDir, fileName);
    src.copy(dest);
    persisted.push(dest.uri);
  }
  return persisted;
}

export async function initDatabase(): Promise<void> {
  db = await SQLite.openDatabaseAsync('sogonsogon.db');
  await requireDb().execAsync(`
    CREATE TABLE IF NOT EXISTS diaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      text TEXT NOT NULL,
      emotions TEXT NOT NULL,
      primaryEmotion TEXT NOT NULL,
      intensity INTEGER DEFAULT 3,
      audioUri TEXT,
      audioUris TEXT DEFAULT '[]',
      questions TEXT DEFAULT '[]',
      audioSyncStatus TEXT DEFAULT 'pending',
      createdAt TEXT NOT NULL
    );
  `);
  // Migration: add audioUris column if missing
  try {
    await requireDb().execAsync(`ALTER TABLE diaries ADD COLUMN audioUris TEXT DEFAULT '[]'`);
  } catch {
    // Column already exists — expected on subsequent launches
  }
  // Migration: add questions column if missing
  try {
    await requireDb().execAsync(`ALTER TABLE diaries ADD COLUMN questions TEXT DEFAULT '[]'`);
  } catch {
    // Column already exists — expected on subsequent launches
  }
  // Migration: add audioSyncStatus column
  try {
    await requireDb().execAsync(`ALTER TABLE diaries ADD COLUMN audioSyncStatus TEXT DEFAULT 'pending'`);
  } catch {
    // Column already exists — expected on subsequent launches
  }

  // Weekly reports table
  await requireDb().execAsync(`
    CREATE TABLE IF NOT EXISTS weekly_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      weekStartDate TEXT UNIQUE NOT NULL,
      weekEndDate TEXT NOT NULL,
      data TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);
}

export async function saveDiary(diary: Omit<Diary, 'id'>): Promise<number> {
  const result = await requireDb().runAsync(
    `INSERT INTO diaries (date, text, emotions, primaryEmotion, intensity, audioUri, audioUris, questions, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    diary.date,
    diary.text,
    JSON.stringify(diary.emotions),
    diary.primaryEmotion,
    diary.intensity,
    diary.audioUri,
    JSON.stringify(diary.audioUris || []),
    JSON.stringify(diary.questions || []),
    diary.createdAt
  );
  const id = result.lastInsertRowId;

  // Firestore 백그라운드 동기화 (실패해도 로컬 저장은 유지)
  if (getCurrentUserId()) {
    const hasAudio = (diary.audioUris || []).length > 0;

    if (hasAudio) {
      // 오디오가 있으면 업로드 완료 후에만 sync (이중 쓰기 방지)
      uploadDiaryAudio(id, diary.audioUris || [])
        .then(async (downloadUrls) => {
          if (downloadUrls.length > 0) {
            await syncDiaryToFirestore({ ...diary, id } as Diary, downloadUrls);
            await updateAudioSyncStatus(id, 'synced');
          }
        })
        .catch(async (err) => {
          logWarn('DiaryDB', 'Audio upload failed', err);
          // 오디오 업로드 실패 시에도 일기 텍스트는 동기화
          try {
            await syncDiaryToFirestore({ ...diary, id } as Diary);
          } catch (e) {
            logWarn('DiaryDB', 'Diary text sync fallback failed', e);
          }
          try {
            await updateAudioSyncStatus(id, 'failed');
          } catch (e) {
            logWarn('DiaryDB', 'Failed to update audio sync status', e);
          }
        });
    } else {
      syncDiaryToFirestore({ ...diary, id } as Diary).catch((err) => logWarn('DiaryDB', 'Diary sync to Firestore failed', err));
    }
  }

  return id;
}

export async function getDiaryById(id: number): Promise<Diary | null> {
  const row = await requireDb().getFirstAsync<DiaryRow>(
    'SELECT * FROM diaries WHERE id = ?',
    id
  );
  if (!row) return null;
  return parseDiaryRow(row);
}

export async function getTodayDiary(date: string): Promise<Diary | null> {
  const row = await requireDb().getFirstAsync<DiaryRow>(
    'SELECT * FROM diaries WHERE date = ? ORDER BY createdAt DESC LIMIT 1',
    date
  );
  if (!row) return null;
  return parseDiaryRow(row);
}

export async function getDiariesByMonth(year: number, month: number): Promise<Diary[]> {
  const monthStr = `${year}-${String(month).padStart(2, '0')}`;
  const rows = await requireDb().getAllAsync<DiaryRow>(
    'SELECT * FROM diaries WHERE date LIKE ? ORDER BY date DESC',
    `${monthStr}%`
  );
  return rows.map(parseDiaryRow);
}

export async function getAllDiaries(): Promise<Diary[]> {
  const rows = await requireDb().getAllAsync<DiaryRow>(
    'SELECT * FROM diaries ORDER BY date DESC'
  );
  return rows.map(parseDiaryRow);
}

export async function getDiariesPaginated(
  offset: number = 0,
  limit: number = PAGINATION_CONFIG.PAGE_SIZE,
): Promise<{ diaries: Diary[]; hasMore: boolean }> {
  const rows = await requireDb().getAllAsync<DiaryRow>(
    'SELECT * FROM diaries ORDER BY date DESC LIMIT ? OFFSET ?',
    limit + 1,
    offset,
  );
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  return { diaries: sliced.map(parseDiaryRow), hasMore };
}

export async function getTotalDiaryCount(): Promise<number> {
  const row = await requireDb().getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM diaries',
  );
  return row?.count || 0;
}

export async function getRecentDiaries(limit: number = 5): Promise<Diary[]> {
  const rows = await requireDb().getAllAsync<DiaryRow>(
    'SELECT * FROM diaries ORDER BY createdAt DESC LIMIT ?',
    limit
  );
  return rows.map(parseDiaryRow);
}

export async function updateDiary(id: number, text: string, emotions: EmotionKey[], primaryEmotion: EmotionKey): Promise<void> {
  await requireDb().runAsync(
    'UPDATE diaries SET text = ?, emotions = ?, primaryEmotion = ? WHERE id = ?',
    text,
    JSON.stringify(emotions),
    primaryEmotion,
    id
  );

  // Firestore 동기화
  if (getCurrentUserId()) {
    const updated = await getDiaryById(id);
    if (updated) syncDiaryToFirestore(updated).catch((err) => logWarn('DiaryDB', 'Updated diary sync failed', err));
  }
}

export async function deleteDiary(id: number): Promise<void> {
  const diary = await getDiaryById(id);
  if (diary?.audioUris) {
    for (const uri of diary.audioUris) {
      try {
        const file = new File(uri);
        if (file.exists) file.delete();
      } catch (err) {
        logWarn('DiaryDB', 'Failed to delete audio file', err);
      }
    }
  }
  await requireDb().runAsync('DELETE FROM diaries WHERE id = ?', id);

  // Firestore 동기화 + Storage 오디오 삭제
  if (getCurrentUserId()) {
    deleteDiaryFromFirestore(id).catch((err) => logWarn('DiaryDB', 'Firestore delete failed', err));
    deleteDiaryAudioFromStorage(id).catch((err) => logWarn('DiaryDB', 'Storage audio delete failed', err));
  }
}

export async function getDiaryStreak(): Promise<number> {
  const rows = await requireDb().getAllAsync<{ date: string }>(
    'SELECT DISTINCT date FROM diaries ORDER BY date DESC'
  );
  if (rows.length === 0) return 0;

  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < rows.length; i++) {
    const expectedDate = new Date(today);
    expectedDate.setDate(expectedDate.getDate() - i);
    const expectedStr = toISODateString(expectedDate);
    if (rows[i].date === expectedStr) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export async function getDiariesWithAudio(): Promise<Diary[]> {
  const rows = await requireDb().getAllAsync<DiaryRow>(
    `SELECT * FROM diaries WHERE audioUris != '[]' AND audioUris IS NOT NULL ORDER BY date DESC`
  );
  return rows.map(parseDiaryRow);
}

export async function getDiariesInRange(startDate: string, endDate: string): Promise<Diary[]> {
  const rows = await requireDb().getAllAsync<DiaryRow>(
    'SELECT * FROM diaries WHERE date >= ? AND date <= ? ORDER BY date DESC',
    startDate,
    endDate
  );
  return rows.map(parseDiaryRow);
}

function escapeLikePattern(raw: string): string {
  return raw.replace(/%/g, '\\%').replace(/_/g, '\\_');
}

export async function searchDiaries(query: string): Promise<Diary[]> {
  const escaped = escapeLikePattern(query.trim());
  const rows = await requireDb().getAllAsync<DiaryRow>(
    `SELECT * FROM diaries WHERE text LIKE ? ESCAPE '\\' ORDER BY date DESC LIMIT ?`,
    `%${escaped}%`,
    SEARCH_CONFIG.RESULTS_LIMIT,
  );
  return rows.map(parseDiaryRow);
}

// ─── 복원 전용 (Firestore → SQLite, 재동기화 방지) ───

export async function saveDiaryFromRestore(diary: Omit<Diary, 'id' | 'audioUri' | 'audioUris'>): Promise<number> {
  const result = await requireDb().runAsync(
    `INSERT INTO diaries (date, text, emotions, primaryEmotion, intensity, audioUri, audioUris, questions, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    diary.date,
    diary.text,
    JSON.stringify(diary.emotions),
    diary.primaryEmotion,
    diary.intensity,
    null,
    JSON.stringify([]),
    JSON.stringify(diary.questions || []),
    diary.createdAt
  );
  return result.lastInsertRowId;
}

export async function saveWeeklyReportFromRestore(report: Omit<WeeklyReport, 'id'>): Promise<number> {
  const result = await requireDb().runAsync(
    `INSERT OR IGNORE INTO weekly_reports (weekStartDate, weekEndDate, data, createdAt)
     VALUES (?, ?, ?, ?)`,
    report.weekStartDate,
    report.weekEndDate,
    JSON.stringify({
      emotionFlow: report.emotionFlow,
      aiAnalysis: report.aiAnalysis,
      highlightBest: report.highlightBest,
      highlightWorst: report.highlightWorst,
      aiAdvice: report.aiAdvice,
      stats: report.stats,
    }),
    report.createdAt
  );
  return result.lastInsertRowId;
}

// ─── Weekly Report CRUD ───

export async function saveWeeklyReport(report: Omit<WeeklyReport, 'id'>): Promise<number> {
  const result = await requireDb().runAsync(
    `INSERT OR REPLACE INTO weekly_reports (weekStartDate, weekEndDate, data, createdAt)
     VALUES (?, ?, ?, ?)`,
    report.weekStartDate,
    report.weekEndDate,
    JSON.stringify({
      emotionFlow: report.emotionFlow,
      aiAnalysis: report.aiAnalysis,
      highlightBest: report.highlightBest,
      highlightWorst: report.highlightWorst,
      aiAdvice: report.aiAdvice,
      stats: report.stats,
    }),
    report.createdAt
  );
  const id = result.lastInsertRowId;

  // Firestore 동기화
  if (getCurrentUserId()) {
    syncWeeklyReportToFirestore({ ...report, id } as WeeklyReport).catch((err) => logWarn('DiaryDB', 'Weekly report sync failed', err));
  }

  return id;
}

export async function getWeeklyReport(weekStartDate: string): Promise<WeeklyReport | null> {
  const row = await requireDb().getFirstAsync<WeeklyReportRow>(
    'SELECT * FROM weekly_reports WHERE weekStartDate = ?',
    weekStartDate
  );
  if (!row) return null;
  return parseWeeklyReportRow(row);
}

export async function getLatestWeeklyReport(): Promise<WeeklyReport | null> {
  const row = await requireDb().getFirstAsync<WeeklyReportRow>(
    'SELECT * FROM weekly_reports ORDER BY weekStartDate DESC LIMIT 1'
  );
  if (!row) return null;
  return parseWeeklyReportRow(row);
}

export async function getAllWeeklyReports(): Promise<WeeklyReport[]> {
  const rows = await requireDb().getAllAsync<WeeklyReportRow>(
    'SELECT * FROM weekly_reports ORDER BY weekStartDate DESC'
  );
  return rows.map(parseWeeklyReportRow);
}

function parseWeeklyReportRow(row: WeeklyReportRow): WeeklyReport {
  const data = JSON.parse(row.data);
  return {
    id: row.id,
    weekStartDate: row.weekStartDate,
    weekEndDate: row.weekEndDate,
    emotionFlow: data.emotionFlow,
    aiAnalysis: data.aiAnalysis,
    highlightBest: data.highlightBest,
    highlightWorst: data.highlightWorst,
    aiAdvice: data.aiAdvice,
    stats: data.stats,
    createdAt: row.createdAt,
  };
}

// ─── Audio Sync Helpers ───

export async function updateAudioSyncStatus(id: number, status: AudioSyncStatus): Promise<void> {
  await requireDb().runAsync('UPDATE diaries SET audioSyncStatus = ? WHERE id = ?', status, id);
}

export async function updateDiaryAudioUris(id: number, audioUris: string[]): Promise<void> {
  await requireDb().runAsync(
    'UPDATE diaries SET audioUris = ? WHERE id = ?',
    JSON.stringify(audioUris),
    id
  );
}

export async function getDiariesWithPendingAudioSync(): Promise<Diary[]> {
  const rows = await requireDb().getAllAsync<DiaryRow>(
    `SELECT * FROM diaries WHERE audioSyncStatus IN ('pending', 'failed') AND audioUris != '[]' AND audioUris IS NOT NULL`
  );
  return rows.map(parseDiaryRow);
}

export async function getOldSyncedDiaryIds(cutoffDate: string): Promise<number[]> {
  const rows = await requireDb().getAllAsync<{ id: number }>(
    `SELECT id FROM diaries WHERE createdAt < ? AND audioSyncStatus = 'synced'`,
    cutoffDate
  );
  return rows.map(r => r.id);
}

export async function getMonthlyDiaryCount(): Promise<number> {
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const row = await requireDb().getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM diaries WHERE date >= ?',
    monthStart
  );
  return row?.count || 0;
}

/**
 * 계정 삭제 시 모든 로컬 데이터 삭제
 */
export async function deleteAllLocalData(): Promise<void> {
  await requireDb().execAsync('DELETE FROM diaries');
  await requireDb().execAsync('DELETE FROM weekly_reports');
}

// ─── Diary Helpers ───

function parseDiaryRow(row: DiaryRow): Diary {
  let audioUris: string[] = [];
  try {
    audioUris = JSON.parse(row.audioUris || '[]');
  } catch (err) {
    logWarn('DiaryDB', 'Failed to parse audioUris JSON', err);
  }
  let questions: string[] = [];
  try {
    questions = JSON.parse(row.questions || '[]');
  } catch (err) {
    logWarn('DiaryDB', 'Failed to parse questions JSON', err);
  }
  let emotions: EmotionKey[] = [];
  try {
    emotions = JSON.parse(row.emotions);
  } catch {
    emotions = [];
  }
  return {
    id: row.id,
    date: row.date,
    text: row.text,
    emotions,
    primaryEmotion: row.primaryEmotion as EmotionKey,
    intensity: row.intensity,
    audioUri: row.audioUri,
    audioUris,
    questions,
    createdAt: row.createdAt,
  };
}
