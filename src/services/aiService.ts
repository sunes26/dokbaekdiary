import { EmotionKey, EMOTION_KEYS } from '../constants/emotions';
import { Diary } from '../types';
import { openaiChat } from './apiClient';
import { API_CONFIG } from '../constants/config';

interface DiaryResult {
  diary: string;
  emotions: EmotionKey[];
  primaryEmotion: EmotionKey;
  intensity: number;
}

export interface WeeklyReportContent {
  aiAnalysis: string;
  highlightBest: { date: string; excerpt: string } | null;
  highlightWorst: { date: string; excerpt: string } | null;
  aiAdvice: string;
}

export async function generateDiary(transcript: string, useAdvancedModel: boolean = false): Promise<DiaryResult> {
  const content = await openaiChat({
    model: useAdvancedModel ? API_CONFIG.ADVANCED_MODEL : API_CONFIG.DEFAULT_MODEL,
    max_tokens: API_CONFIG.DIARY_MAX_TOKENS,
    messages: [
      {
        role: 'system',
        content: '당신은 감성적인 일기 작가입니다. 사용자가 AI 질문에 음성으로 답한 여러 Q&A 기록을 바탕으로, 따뜻하고 공감가는 1인칭 일기를 작성해주세요. 각 답변의 내용을 자연스럽게 종합하여 하나의 일기로 만들어주세요.',
      },
      {
        role: 'user',
        content: `규칙:
1. 300~500자의 1인칭 일기를 작성하세요.
2. 여러 Q&A 답변을 종합하여 하루의 흐름이 자연스럽게 이어지도록 작성하세요.
3. 감정 키워드를 3~5개 추출하세요. 가능한 감정: 기쁨, 평온, 피로, 불안, 슬픔, 분노
4. 가장 강한 감정 하나를 primaryEmotion으로 선택하세요.
5. 감정 강도를 1~5로 평가하세요.

반드시 아래 JSON 형식으로만 응답하세요:
{
  "diary": "일기 내용...",
  "emotions": ["감정1", "감정2", "감정3"],
  "primaryEmotion": "주요감정",
  "intensity": 3
}

사용자의 Q&A 음성 기록:
${transcript}`,
      },
    ],
  });

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse API response');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error('AI 응답의 JSON 파싱에 실패했습니다');
  }

  // Validate and sanitize
  const rawEmotions = Array.isArray(parsed.emotions) ? parsed.emotions : [];
  const validEmotions = rawEmotions.filter(
    (e: unknown): e is EmotionKey => typeof e === 'string' && EMOTION_KEYS.includes(e as EmotionKey),
  );
  const emotions: EmotionKey[] = validEmotions.length > 0 ? validEmotions : ['평온'];
  const primaryEmotion: EmotionKey = typeof parsed.primaryEmotion === 'string' && EMOTION_KEYS.includes(parsed.primaryEmotion as EmotionKey)
    ? (parsed.primaryEmotion as EmotionKey)
    : emotions[0];
  const rawIntensity = typeof parsed.intensity === 'number' ? parsed.intensity : 3;
  const intensity = Math.max(1, Math.min(5, Math.round(rawIntensity)));

  const diaryText = typeof parsed.diary === 'string' ? parsed.diary.trim() : '';
  if (diaryText.length === 0) {
    throw new Error('AI가 일기 내용을 생성하지 못했습니다. 다시 시도해주세요.');
  }

  return {
    diary: diaryText,
    emotions,
    primaryEmotion,
    intensity,
  };
}

export async function generateWeeklyReport(diaries: Diary[], useAdvancedModel: boolean = false): Promise<WeeklyReportContent> {
  if (diaries.length < 2) {
    return {
      aiAnalysis: '이번 주는 기록이 충분하지 않아 분석을 준비하지 못했어요. 다음 주에는 더 많은 이야기를 들려주세요!',
      highlightBest: null,
      highlightWorst: null,
      aiAdvice: '매일 3분, 하루를 돌아보는 습관을 만들어보세요. 작은 기록이 큰 변화를 만들어요.',
    };
  }

  const diaryEntries = diaries.map(d => {
    const text = d.text.length > 200 ? d.text.slice(0, 200) + '...' : d.text;
    return `[${d.date}] 감정: ${d.primaryEmotion} (강도 ${d.intensity}/5)\n${text}`;
  }).join('\n\n');

  const content = await openaiChat({
    model: useAdvancedModel ? API_CONFIG.ADVANCED_MODEL : API_CONFIG.DEFAULT_MODEL,
    max_tokens: API_CONFIG.REPORT_MAX_TOKENS,
    messages: [
      {
        role: 'system',
        content: '당신은 따뜻하고 공감 능력이 뛰어난 감정 분석 코치입니다. 사용자의 일주일 일기 데이터를 분석하여 주간 감정 리포트를 작성합니다. 한국어로 답변하세요.',
      },
      {
        role: 'user',
        content: `아래는 사용자의 이번 주 일기 기록입니다. 분석하여 JSON으로 응답하세요.

규칙:
1. aiAnalysis: 이번 주 감정 흐름을 2~3문장으로 분석 (따뜻한 톤, 구체적 요일 언급)
2. highlightBest: 가장 긍정적인 순간 (date + 일기에서 1~2문장 발췌). 없으면 null
3. highlightWorst: 가장 힘들었던 순간 (date + 일기에서 1~2문장 발췌). 없으면 null
4. aiAdvice: 감정 패턴을 기반으로 다음 주를 위한 구체적 조언 1가지 (2~3문장)

반드시 아래 JSON 형식으로만 응답하세요:
{
  "aiAnalysis": "분석 내용...",
  "highlightBest": { "date": "YYYY-MM-DD", "excerpt": "발췌 내용..." },
  "highlightWorst": { "date": "YYYY-MM-DD", "excerpt": "발췌 내용..." },
  "aiAdvice": "조언 내용..."
}

이번 주 일기:
${diaryEntries}`,
      },
    ],
  });

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Failed to parse weekly report response');
  }

  try {
    const raw = JSON.parse(jsonMatch[0]);
    const report: WeeklyReportContent = {
      aiAnalysis: typeof raw.aiAnalysis === 'string' ? raw.aiAnalysis : '분석을 생성하지 못했습니다.',
      highlightBest: raw.highlightBest?.date ? raw.highlightBest : null,
      highlightWorst: raw.highlightWorst?.date ? raw.highlightWorst : null,
      aiAdvice: typeof raw.aiAdvice === 'string' ? raw.aiAdvice : '',
    };
    return report;
  } catch {
    throw new Error('주간 리포트 JSON 파싱에 실패했습니다');
  }
}
