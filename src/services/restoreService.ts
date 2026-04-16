import { auth } from './firebase';
import { fetchDiariesFromFirestore, fetchWeeklyReportsFromFirestore } from './firestoreSync';
import {
  getAllDiaries,
  getAllWeeklyReports,
  saveDiaryFromRestore,
  saveWeeklyReportFromRestore,
  updateDiaryAudioUris,
} from './diaryDatabase';
import { downloadDiaryAudio } from './audioStorageService';
import { logWarn } from '../utils/logger';

/**
 * 로그인 시 Firestore에 있지만 로컬에 없는 데이터를 SQLite로 복원
 * date(일기) / weekStartDate(리포트)를 기준으로 중복 방지
 * 오디오 파일도 Firebase Storage에서 다운로드
 */
export async function restoreFromFirestore(): Promise<{
  diariesRestored: number;
  reportsRestored: number;
}> {
  const uid = auth.currentUser?.uid;
  if (!uid) return { diariesRestored: 0, reportsRestored: 0 };

  let diariesRestored = 0;
  let reportsRestored = 0;

  // 1. 일기 복원
  const remoteDiaries = await fetchDiariesFromFirestore();
  const localDiaries = await getAllDiaries();
  const localDatesSet = new Set(localDiaries.map(d => d.date));

  for (const remoteDiary of remoteDiaries) {
    if (!localDatesSet.has(remoteDiary.date)) {
      const localId = await saveDiaryFromRestore(remoteDiary);
      diariesRestored++;

      // 오디오 파일은 백그라운드에서 다운로드 — 텍스트 복원과 분리하여 실패해도 일기 내용은 유지
      const audioUrls = remoteDiary.audioDownloadUrls || [];
      if (audioUrls.length > 0) {
        downloadDiaryAudio(audioUrls)
          .then(async (localUris) => {
            if (localUris.length > 0) {
              await updateDiaryAudioUris(localId, localUris);
            }
          })
          .catch((err) => logWarn('Restore', 'Audio download failed', err));
      }
    }
  }

  // 2. 주간 리포트 복원
  const remoteReports = await fetchWeeklyReportsFromFirestore();
  const localReports = await getAllWeeklyReports();
  const localWeekDatesSet = new Set(localReports.map(r => r.weekStartDate));

  for (const remoteReport of remoteReports) {
    if (!localWeekDatesSet.has(remoteReport.weekStartDate)) {
      await saveWeeklyReportFromRestore(remoteReport);
      reportsRestored++;
    }
  }

  return { diariesRestored, reportsRestored };
}
