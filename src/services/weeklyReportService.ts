import { WeeklyReport, Diary } from '../types';
import { EMOTION_COLORS, EmotionKey } from '../constants/emotions';
import { getDiariesInRange, getDiaryStreak, saveWeeklyReport, getWeeklyReport } from './diaryDatabase';
import { generateWeeklyReport } from './aiService';

export function getLastMondayDate(): string {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon, ...
  const diff = day === 0 ? 6 : day - 1; // 일요일이면 6일 전, 아니면 (day-1)일 전
  const lastMonday = new Date(now);
  lastMonday.setDate(now.getDate() - diff - 7); // 지난주 월요일
  return formatLocalDate(lastMonday);
}

export function getCurrentMondayDate(): string {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? 6 : day - 1;
  const monday = new Date(now);
  monday.setDate(now.getDate() - diff);
  return formatLocalDate(monday);
}

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getSundayFromMonday(mondayStr: string): string {
  const monday = new Date(mondayStr + 'T00:00:00');
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return formatLocalDate(sunday);
}

export async function getOrGenerateWeeklyReport(weekStartDate?: string): Promise<WeeklyReport> {
  const mondayStr = weekStartDate || getLastMondayDate();

  const cached = await getWeeklyReport(mondayStr);
  if (cached) return cached;

  return await generateAndSaveWeeklyReport(mondayStr);
}

async function generateAndSaveWeeklyReport(mondayStr: string): Promise<WeeklyReport> {
  const sundayStr = getSundayFromMonday(mondayStr);

  // 해당 주 일기 조회
  const diaries = await getDiariesInRange(mondayStr, sundayStr);
  const streak = await getDiaryStreak();

  // 7일 감정 흐름 생성
  const emotionFlow = buildEmotionFlow(mondayStr, diaries);

  // 로컬 통계 계산
  const stats = computeStats(diaries, streak);

  // GPT-4o AI 분석
  const aiContent = await generateWeeklyReport(diaries);

  const report: Omit<WeeklyReport, 'id'> = {
    weekStartDate: mondayStr,
    weekEndDate: sundayStr,
    emotionFlow,
    aiAnalysis: aiContent.aiAnalysis,
    highlightBest: aiContent.highlightBest,
    highlightWorst: aiContent.highlightWorst,
    aiAdvice: aiContent.aiAdvice,
    stats,
    createdAt: new Date().toISOString(),
  };

  const id = await saveWeeklyReport(report);
  return { ...report, id };
}

function buildEmotionFlow(mondayStr: string, diaries: Diary[]) {
  const monday = new Date(mondayStr + 'T00:00:00');
  const flow: WeeklyReport['emotionFlow'] = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const dateStr = formatLocalDate(date);

    const diary = diaries.find(d => d.date === dateStr);
    if (diary) {
      const emotionStyle = EMOTION_COLORS[diary.primaryEmotion];
      flow.push({
        date: dateStr,
        emoji: emotionStyle?.emoji || '📝',
        emotion: diary.primaryEmotion,
      });
    } else {
      flow.push({ date: dateStr, emoji: '', emotion: null });
    }
  }

  return flow;
}

function computeStats(diaries: Diary[], streak: number): WeeklyReport['stats'] {
  const uniqueDates = new Set(diaries.map(d => d.date));
  const daysRecorded = uniqueDates.size;

  // 가장 많이 느낀 감정
  const counts: Partial<Record<EmotionKey, number>> = {};
  diaries.forEach(d => {
    counts[d.primaryEmotion] = (counts[d.primaryEmotion] || 0) + 1;
  });

  let topEmotion: EmotionKey | null = null;
  let maxCount = 0;
  for (const [emotion, count] of Object.entries(counts)) {
    if (count > maxCount) {
      maxCount = count;
      topEmotion = emotion as EmotionKey;
    }
  }

  return { daysRecorded, topEmotion, streak };
}
