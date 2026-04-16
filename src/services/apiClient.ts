import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';
import { auth } from './firebase';

const FUNCTIONS_BASE_URL = Constants.expoConfig?.extra?.functionsBaseUrl || '';
const DEFAULT_TIMEOUT_MS = 30_000;
import { STORAGE_KEYS } from '../constants/storageKeys';

const DAILY_CALL_LIMIT_KEY = STORAGE_KEYS.DAILY_CALL_LIMIT;

const ALLOWED_AUDIO_EXTENSIONS = new Set(['m4a', 'mp3', 'wav', 'webm', 'ogg', 'flac']);
const ALLOWED_TTS_VOICES = new Set(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']);
const ALLOWED_TTS_MODELS = new Set(['tts-1', 'tts-1-hd']);
const MAX_TTS_INPUT_LENGTH = 4096;

export function hasApiKey(): boolean {
  // Firebase Function 프록시 사용 시 클라이언트 API 키 불필요
  // 대신 Firebase Auth 로그인 여부로 판단
  return auth.currentUser !== null;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timerId: ReturnType<typeof setTimeout>;
  const timer = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => reject(new Error('network timeout')), ms);
  });
  return Promise.race([promise, timer]).finally(() => clearTimeout(timerId));
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');
  const idToken = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${idToken}`,
  };
}

async function trackApiCall(): Promise<void> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = await AsyncStorage.getItem(DAILY_CALL_LIMIT_KEY);
    const data = raw ? JSON.parse(raw) : { date: today, count: 0 };
    if (data.date !== today) {
      data.date = today;
      data.count = 0;
    }
    data.count += 1;
    await AsyncStorage.setItem(DAILY_CALL_LIMIT_KEY, JSON.stringify(data));
  } catch {
    // tracking failure should not block API calls
  }
}

export async function getDailyApiCallCount(): Promise<number> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = await AsyncStorage.getItem(DAILY_CALL_LIMIT_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    return data.date === today ? data.count : 0;
  } catch {
    return 0;
  }
}

interface ChatCompletionParams {
  model: string;
  max_tokens: number;
  messages: Array<{ role: string; content: string }>;
}

export async function openaiChat(
  params: ChatCompletionParams,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<string> {
  if (!hasApiKey()) {
    throw new Error('로그인이 필요합니다');
  }
  if (!FUNCTIONS_BASE_URL) {
    throw new Error('API 서버가 설정되지 않았습니다 (functionsBaseUrl)');
  }

  await trackApiCall();
  const headers = await getAuthHeaders();

  const response = await withTimeout(
    fetch(`${FUNCTIONS_BASE_URL}/openaiChat`, {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    }),
    timeoutMs,
  );

  if (!response.ok) {
    if (response.status === 429) throw new Error('일일 사용 한도를 초과했습니다');
    throw new Error(`AI service error (${response.status})`);
  }

  const data = await response.json();
  if (!data.content) {
    throw new Error('AI returned empty response');
  }
  return data.content;
}

export async function openaiTranscribe(
  audioUri: string,
  language: string = 'ko',
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<string> {
  if (!hasApiKey()) {
    throw new Error('로그인이 필요합니다');
  }
  if (!FUNCTIONS_BASE_URL) {
    throw new Error('API 서버가 설정되지 않았습니다 (functionsBaseUrl)');
  }

  await trackApiCall();
  const headers = await getAuthHeaders();

  // 오디오 파일을 base64로 인코딩하여 전송 (expo-file-system 새 API)
  const audioFile = new File(audioUri);
  const audioBase64 = await audioFile.base64();

  const response = await withTimeout(
    fetch(`${FUNCTIONS_BASE_URL}/openaiTranscribe`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ audioBase64, language }),
    }),
    timeoutMs,
  );

  if (!response.ok) {
    if (response.status === 429) throw new Error('일일 사용 한도를 초과했습니다');
    throw new Error(`STT service error (${response.status})`);
  }

  const data = await response.json();
  return data.text;
}

interface TTSParams {
  model?: string;
  voice?: string;
  input: string;
  response_format?: string;
}

export async function openaiTTS(
  params: TTSParams,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<ArrayBuffer> {
  if (!hasApiKey()) {
    throw new Error('로그인이 필요합니다');
  }
  if (!FUNCTIONS_BASE_URL) {
    throw new Error('API 서버가 설정되지 않았습니다 (functionsBaseUrl)');
  }

  if (!params.input || params.input.length === 0) throw new Error('TTS input is empty');
  if (params.input.length > MAX_TTS_INPUT_LENGTH) throw new Error(`TTS input exceeds ${MAX_TTS_INPUT_LENGTH} characters`);

  await trackApiCall();
  const headers = await getAuthHeaders();

  const model = ALLOWED_TTS_MODELS.has(params.model ?? '') ? params.model! : 'tts-1';
  const voice = ALLOWED_TTS_VOICES.has(params.voice ?? '') ? params.voice! : 'nova';

  const response = await withTimeout(
    fetch(`${FUNCTIONS_BASE_URL}/openaiTts`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        voice,
        input: params.input,
        response_format: params.response_format || 'mp3',
      }),
    }),
    timeoutMs,
  );

  if (!response.ok) {
    if (response.status === 429) throw new Error('일일 사용 한도를 초과했습니다');
    throw new Error(`TTS service error (${response.status})`);
  }

  return response.arrayBuffer();
}
