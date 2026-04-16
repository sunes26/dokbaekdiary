import { getDiariesWithPendingAudioSync, getOldSyncedDiaryIds, updateAudioSyncStatus } from './diaryDatabase';
import { uploadDiaryAudio, cleanupOldAudio } from './audioStorageService';
import { syncDiaryToFirestore } from './firestoreSync';
import { auth } from './firebase';
import { logWarn } from '../utils/logger';

/**
 * 실패/대기 중인 오디오 업로드 재시도
 * 앱 시작 시 백그라운드로 실행
 */
export async function retryPendingAudioUploads(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;

  const pendingDiaries = await getDiariesWithPendingAudioSync();
  if (pendingDiaries.length === 0) return;

  logWarn('AudioSync', `오디오 업로드 재시도: ${pendingDiaries.length}개`);

  for (const diary of pendingDiaries) {
    try {
      const downloadUrls = await uploadDiaryAudio(diary.id, diary.audioUris || []);
      if (downloadUrls.length > 0) {
        await syncDiaryToFirestore(diary, downloadUrls);
        await updateAudioSyncStatus(diary.id, 'synced');
      }
    } catch (err) {
      logWarn('AudioSync', 'Retry upload failed', err);
    }
  }
}

/**
 * 6개월 이상 된 오디오 파일을 Firebase Storage에서 삭제
 * 로컬 오디오는 유지 (Storage 비용 절감 목적)
 */
export async function cleanupOldAudioFiles(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setDate(1); // 엣지 케이스 방지 (1/31 - 6개월 = 7/31이 아닌 8/1 문제)
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const cutoffDate = sixMonthsAgo.toISOString();

  const oldIds = await getOldSyncedDiaryIds(cutoffDate);
  if (oldIds.length === 0) return;

  logWarn('AudioSync', `6개월 이전 오디오 정리: ${oldIds.length}개`);
  const deleted = await cleanupOldAudio(oldIds);
  logWarn('AudioSync', `오디오 정리 완료: ${deleted}개 삭제`);
}
