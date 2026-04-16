import { ref, uploadBytes, getDownloadURL, deleteObject, listAll } from 'firebase/storage';
import { Paths, File, Directory } from 'expo-file-system';
import { storage, auth } from './firebase';
import { logWarn } from '../utils/logger';

function ensureAudioDir(): Directory {
  const audioDir = new Directory(Paths.document, 'audio');
  if (!audioDir.exists) {
    audioDir.create({ intermediates: true });
  }
  return audioDir;
}

/**
 * 로컬 오디오 파일들을 Firebase Storage에 업로드
 * 경로: users/{uid}/audio/{diaryId}/{index}.m4a
 * @returns 다운로드 URL 배열
 */
export async function uploadDiaryAudio(
  diaryId: number,
  audioUris: string[]
): Promise<string[]> {
  const uid = auth.currentUser?.uid;
  if (!uid || audioUris.length === 0) return [];

  const downloadUrls: string[] = [];

  for (let i = 0; i < audioUris.length; i++) {
    try {
      const localFile = new File(audioUris[i]);
      if (!localFile.exists) continue;

      const storageRef = ref(storage, `users/${uid}/audio/${diaryId}/${i}.m4a`);

      // 로컬 파일을 blob으로 변환 후 업로드
      const response = await fetch(audioUris[i]);
      const blob = await response.blob();
      await uploadBytes(storageRef, blob);

      const url = await getDownloadURL(storageRef);
      downloadUrls.push(url);
    } catch (err) {
      logWarn('AudioStorage', 'Upload failed', err);
    }
  }

  return downloadUrls;
}

/**
 * Firebase Storage에서 오디오 파일 다운로드 → 로컬 저장
 * @returns 로컬 URI 배열
 */
export async function downloadDiaryAudio(
  downloadUrls: string[]
): Promise<string[]> {
  if (downloadUrls.length === 0) return [];

  const audioDir = ensureAudioDir();
  const localUris: string[] = [];

  for (let i = 0; i < downloadUrls.length; i++) {
    try {
      const fileName = `restored_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}.m4a`;
      const destFile = new File(audioDir, fileName);

      const urlHostname = new URL(downloadUrls[i]).hostname;
      if (urlHostname !== 'firebasestorage.googleapis.com') {
        logWarn('AudioStorage', `Skipping untrusted URL hostname: ${urlHostname}`);
        continue;
      }

      // expo-file-system 새 API로 다운로드
      await File.downloadFileAsync(downloadUrls[i], destFile, { idempotent: true });
      localUris.push(destFile.uri);
    } catch (err) {
      logWarn('AudioStorage', 'Download failed', err);
    }
  }

  return localUris;
}

/**
 * Firebase Storage에서 일기의 오디오 파일 삭제
 */
export async function deleteDiaryAudioFromStorage(diaryId: number): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;

  try {
    const dirRef = ref(storage, `users/${uid}/audio/${diaryId}`);
    const result = await listAll(dirRef);
    await Promise.all(result.items.map((item) => deleteObject(item)));
  } catch (err) {
    logWarn('AudioStorage', 'Delete failed', err);
  }
}

/**
 * 계정 삭제 시 유저의 모든 오디오 파일 삭제 (Firebase Storage + 로컬)
 */
export async function deleteAllUserAudioFiles(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;

  try {
    const userAudioRef = ref(storage, `users/${uid}/audio`);
    const result = await listAll(userAudioRef);
    // 각 diary 폴더 내 파일들 삭제
    for (const prefix of result.prefixes) {
      const subResult = await listAll(prefix);
      await Promise.all(subResult.items.map((item) => deleteObject(item)));
    }
    // 최상위 파일들도 삭제
    await Promise.all(result.items.map((item) => deleteObject(item)));
  } catch (err) {
    logWarn('AudioStorage', 'Delete all user audio failed', err);
  }

  // 로컬 오디오 디렉토리 삭제
  try {
    const audioDir = new Directory(Paths.document, 'audio');
    if (audioDir.exists) {
      audioDir.delete();
    }
  } catch (err) {
    logWarn('AudioStorage', 'Delete local audio dir failed', err);
  }
}

/**
 * 6개월 이전 오디오 파일 정리
 */
export async function cleanupOldAudio(
  oldDiaryIds: number[]
): Promise<number> {
  let deleted = 0;
  for (const diaryId of oldDiaryIds) {
    try {
      await deleteDiaryAudioFromStorage(diaryId);
      deleted++;
    } catch (err) {
      logWarn('AudioStorage', `Failed to cleanup audio for diary ${diaryId}`, err);
    }
  }
  return deleted;
}
