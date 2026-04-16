import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  writeBatch,
} from 'firebase/firestore';
import { firestore, auth } from './firebase';
import { Diary, WeeklyReport } from '../types';

// ─── 유저 프로필 ───

/**
 * 회원가입 시 유저 프로필 문서 생성
 */
export async function createUserProfile(data: {
  name: string;
  email: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return;

  const userDocRef = doc(firestore, 'users', uid);
  await setDoc(userDocRef, {
    name: data.name,
    email: data.email,
    createdAt: new Date().toISOString(),
  });
}

/**
 * Firestore에서 유저 프로필 가져오기 (기기 변경 시 복원용)
 */
export async function fetchUserProfile(): Promise<{ name: string; email: string } | null> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return null;

  const userDocRef = doc(firestore, 'users', uid);
  const snapshot = await getDoc(userDocRef);
  if (!snapshot.exists()) return null;

  const data = snapshot.data();
  return { name: data.name, email: data.email };
}

// ─── 헬퍼 ───

function userDiariesRef() {
  const uid = auth.currentUser?.uid || null;
  if (!uid) throw new Error('Not authenticated');
  return collection(firestore, 'users', uid, 'diaries');
}

function userWeeklyReportsRef() {
  const uid = auth.currentUser?.uid || null;
  if (!uid) throw new Error('Not authenticated');
  return collection(firestore, 'users', uid, 'weeklyReports');
}

// ─── Diary 동기화 ───

/**
 * 단일 일기를 Firestore에 업로드
 * audioUri/audioUris는 로컬 전용이므로 제외
 */
export async function syncDiaryToFirestore(
  diary: Diary,
  audioDownloadUrls?: string[]
): Promise<void> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return;

  const docRef = doc(userDiariesRef(), String(diary.id));
  await setDoc(docRef, {
    localId: diary.id,
    date: diary.date,
    text: diary.text,
    emotions: diary.emotions,
    primaryEmotion: diary.primaryEmotion,
    intensity: diary.intensity,
    questions: diary.questions || [],
    audioDownloadUrls: audioDownloadUrls || [],
    createdAt: diary.createdAt,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * 일기 삭제를 Firestore에 반영
 */
export async function deleteDiaryFromFirestore(diaryId: number): Promise<void> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return;

  const docRef = doc(userDiariesRef(), String(diaryId));
  await deleteDoc(docRef);
}

/**
 * Firestore에서 모든 일기 가져오기 (기기 변경 시 복원용)
 */
export async function fetchDiariesFromFirestore(): Promise<
  (Omit<Diary, 'audioUri' | 'audioUris'> & { audioDownloadUrls?: string[] })[]
> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return [];

  const q = query(userDiariesRef(), orderBy('date', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: data.localId,
      date: data.date,
      text: data.text,
      emotions: data.emotions,
      primaryEmotion: data.primaryEmotion,
      intensity: data.intensity,
      questions: data.questions || [],
      audioDownloadUrls: data.audioDownloadUrls || [],
      createdAt: data.createdAt,
    };
  });
}

/**
 * 로컬 SQLite 일기 전체를 Firestore에 일괄 업로드 (초기 동기화)
 */
export async function batchSyncDiaries(diaries: Diary[]): Promise<void> {
  const uid = auth.currentUser?.uid || null;
  if (!uid || diaries.length === 0) return;

  // Firestore batch는 최대 500개씩
  const BATCH_SIZE = 500;
  for (let i = 0; i < diaries.length; i += BATCH_SIZE) {
    const batch = writeBatch(firestore);
    const chunk = diaries.slice(i, i + BATCH_SIZE);

    for (const diary of chunk) {
      const docRef = doc(userDiariesRef(), String(diary.id));
      batch.set(docRef, {
        localId: diary.id,
        date: diary.date,
        text: diary.text,
        emotions: diary.emotions,
        primaryEmotion: diary.primaryEmotion,
        intensity: diary.intensity,
        questions: diary.questions || [],
        createdAt: diary.createdAt,
        updatedAt: new Date().toISOString(),
      });
    }

    await batch.commit();
  }
}

// ─── Weekly Report 동기화 ───

export async function syncWeeklyReportToFirestore(report: WeeklyReport): Promise<void> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return;

  const docRef = doc(userWeeklyReportsRef(), report.weekStartDate);
  await setDoc(docRef, {
    weekStartDate: report.weekStartDate,
    weekEndDate: report.weekEndDate,
    emotionFlow: report.emotionFlow,
    aiAnalysis: report.aiAnalysis,
    highlightBest: report.highlightBest,
    highlightWorst: report.highlightWorst,
    aiAdvice: report.aiAdvice,
    stats: report.stats,
    createdAt: report.createdAt,
  });
}

/**
 * 계정 삭제 시 유저의 모든 Firestore 데이터 삭제
 * (diaries 서브컬렉션, weeklyReports 서브컬렉션, users 문서)
 */
export async function deleteAllUserData(): Promise<void> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return;

  const BATCH_SIZE = 500;

  // 1. diaries 서브컬렉션 삭제
  const diariesSnapshot = await getDocs(collection(firestore, 'users', uid, 'diaries'));
  for (let i = 0; i < diariesSnapshot.docs.length; i += BATCH_SIZE) {
    const batch = writeBatch(firestore);
    const chunk = diariesSnapshot.docs.slice(i, i + BATCH_SIZE);
    for (const d of chunk) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }

  // 2. weeklyReports 서브컬렉션 삭제
  const reportsSnapshot = await getDocs(collection(firestore, 'users', uid, 'weeklyReports'));
  for (let i = 0; i < reportsSnapshot.docs.length; i += BATCH_SIZE) {
    const batch = writeBatch(firestore);
    const chunk = reportsSnapshot.docs.slice(i, i + BATCH_SIZE);
    for (const d of chunk) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }

  // 3. users 문서 삭제
  await deleteDoc(doc(firestore, 'users', uid));
}

export async function fetchWeeklyReportsFromFirestore(): Promise<Omit<WeeklyReport, 'id'>[]> {
  const uid = auth.currentUser?.uid || null;
  if (!uid) return [];

  const q = query(userWeeklyReportsRef(), orderBy('weekStartDate', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      weekStartDate: data.weekStartDate,
      weekEndDate: data.weekEndDate,
      emotionFlow: data.emotionFlow,
      aiAnalysis: data.aiAnalysis,
      highlightBest: data.highlightBest,
      highlightWorst: data.highlightWorst,
      aiAdvice: data.aiAdvice,
      stats: data.stats,
      createdAt: data.createdAt,
    };
  });
}

