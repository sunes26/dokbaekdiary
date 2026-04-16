import { Paths, File, Directory } from 'expo-file-system';
import { openaiTTS } from './apiClient';
import { logWarn } from '../utils/logger';

function hashCode(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function ensureTTSCacheDir(): Directory {
  const cacheDir = new Directory(Paths.document, 'tts-cache');
  if (!cacheDir.exists) {
    cacheDir.create({ intermediates: true });
  }
  return cacheDir;
}

export async function getTTSAudio(text: string): Promise<string> {
  const cacheDir = ensureTTSCacheDir();
  const fileName = `tts_${hashCode(text)}.mp3`;
  const cachedFile = new File(cacheDir, fileName);

  if (cachedFile.exists) {
    return cachedFile.uri;
  }

  const arrayBuffer = await openaiTTS({ input: text });
  const bytes = new Uint8Array(arrayBuffer);
  cachedFile.write(bytes);

  return cachedFile.uri;
}

export async function preloadQuestionTTS(questions: string[]): Promise<string[]> {
  const results = await Promise.allSettled(questions.map(q => getTTSAudio(q)));
  return results.map((r, i) => {
    if (r.status === 'fulfilled') return r.value;
    logWarn('TTS', `Failed to preload TTS for question ${i}`, r.reason);
    return '';
  });
}
