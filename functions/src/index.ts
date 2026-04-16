import { onRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import OpenAI from 'openai';
import { defineString } from 'firebase-functions/params';

admin.initializeApp();

const openaiApiKey = defineString('OPENAI_API_KEY');

let _openai: OpenAI | null = null;
function getOpenAI(): OpenAI {
  if (!_openai) {
    _openai = new OpenAI({ apiKey: openaiApiKey.value() });
  }
  return _openai;
}

// Rate limiting: userId별 일일 호출 제한
const DAILY_LIMIT = 100;
const rateLimitMap = new Map<string, { date: string; count: number }>();

function checkRateLimit(userId: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  const entry = rateLimitMap.get(userId);
  if (!entry || entry.date !== today) {
    rateLimitMap.set(userId, { date: today, count: 1 });
    return true;
  }
  if (entry.count >= DAILY_LIMIT) return false;
  entry.count += 1;
  return true;
}

// Firebase ID Token 검증
async function verifyAuth(authHeader: string | undefined): Promise<string> {
  if (!authHeader?.startsWith('Bearer ')) {
    throw new Error('Missing or invalid Authorization header');
  }
  const token = authHeader.slice(7);
  const decoded = await admin.auth().verifyIdToken(token);
  return decoded.uid;
}

// POST /openai-chat — GPT 채팅
export const openaiChat = onRequest(
  { cors: true, region: 'asia-northeast3', memory: '256MiB' },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    try {
      const userId = await verifyAuth(req.headers.authorization);
      if (!checkRateLimit(userId)) {
        res.status(429).json({ error: 'Daily API limit exceeded' });
        return;
      }

      const { model, max_tokens, messages } = req.body;

      const completion = await getOpenAI().chat.completions.create({
        model: model || 'gpt-4o-mini',
        max_tokens: Math.min(max_tokens || 2048, 4096),
        messages,
      });

      const content = completion.choices?.[0]?.message?.content;
      if (!content) {
        res.status(502).json({ error: 'AI returned empty response' });
        return;
      }

      res.json({ content });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      const status = message.includes('Authorization') ? 401 : 500;
      res.status(status).json({ error: message });
    }
  }
);

// POST /openai-transcribe — Whisper STT
export const openaiTranscribe = onRequest(
  { cors: true, region: 'asia-northeast3', memory: '512MiB' },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    try {
      const userId = await verifyAuth(req.headers.authorization);
      if (!checkRateLimit(userId)) {
        res.status(429).json({ error: 'Daily API limit exceeded' });
        return;
      }

      // 클라이언트가 multipart/form-data로 오디오 파일을 보내지 않고,
      // base64 인코딩된 오디오 데이터를 JSON body로 보냄
      const { audioBase64, language } = req.body;
      if (!audioBase64) {
        res.status(400).json({ error: 'audioBase64 is required' });
        return;
      }

      const buffer = Buffer.from(audioBase64, 'base64');
      const file = new File([buffer], 'recording.m4a', { type: 'audio/m4a' });

      const transcription = await getOpenAI().audio.transcriptions.create({
        model: 'whisper-1',
        file,
        language: language || 'ko',
      });

      res.json({ text: transcription.text });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      const status = message.includes('Authorization') ? 401 : 500;
      res.status(status).json({ error: message });
    }
  }
);

// POST /openai-tts — Text-to-Speech
export const openaiTts = onRequest(
  { cors: true, region: 'asia-northeast3', memory: '256MiB' },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    try {
      const userId = await verifyAuth(req.headers.authorization);
      if (!checkRateLimit(userId)) {
        res.status(429).json({ error: 'Daily API limit exceeded' });
        return;
      }

      const { input, model, voice, response_format } = req.body;
      if (!input || input.length === 0) {
        res.status(400).json({ error: 'input is required' });
        return;
      }
      if (input.length > 4096) {
        res.status(400).json({ error: 'input exceeds 4096 characters' });
        return;
      }

      const ALLOWED_VOICES = new Set(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']);
      const ALLOWED_MODELS = new Set(['tts-1', 'tts-1-hd']);

      const mp3 = await getOpenAI().audio.speech.create({
        model: ALLOWED_MODELS.has(model) ? model : 'tts-1',
        voice: ALLOWED_VOICES.has(voice) ? voice : 'nova',
        input,
        response_format: response_format || 'mp3',
      });

      const arrayBuffer = await mp3.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.set('Content-Type', 'audio/mpeg');
      res.send(buffer);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      const status = message.includes('Authorization') ? 401 : 500;
      res.status(status).json({ error: message });
    }
  }
);
