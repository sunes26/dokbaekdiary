import { EmotionKey } from '../constants/emotions';

// ─── API Response Types ───

export interface OpenAIChatResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface OpenAITranscriptionResponse {
  text: string;
}

// ─── Error Types ───

export interface AppError {
  code: 'NETWORK' | 'API_KEY' | 'STT' | 'DIARY_GENERATION' | 'STORAGE' | 'AUTH' | 'UNKNOWN';
  message: string;
  originalError?: unknown;
}

// ─── Pagination ───

export interface PaginatedResult<T> {
  data: T[];
  hasMore: boolean;
  total?: number;
}

// ─── Domain Models ───

export interface Diary {
  id: number;
  date: string; // YYYY-MM-DD
  text: string;
  emotions: EmotionKey[];
  primaryEmotion: EmotionKey;
  intensity: number; // 1-5
  audioUri: string | null;
  audioUris: string[];
  questions: string[];
  createdAt: string;
}

export interface WeeklyReport {
  id: number;
  weekStartDate: string; // YYYY-MM-DD (Monday)
  weekEndDate: string; // YYYY-MM-DD (Sunday)
  emotionFlow: { date: string; emoji: string; emotion: EmotionKey | null }[];
  aiAnalysis: string;
  highlightBest: { date: string; excerpt: string } | null;
  highlightWorst: { date: string; excerpt: string } | null;
  aiAdvice: string;
  stats: { daysRecorded: number; topEmotion: EmotionKey | null; streak: number };
  createdAt: string;
}

export type RootStackParamList = {
  MainTabs: undefined;
  Record: undefined;
  Converting: { audioUris: string[]; questions: string[] };
  DiaryEdit: { diaryText: string; emotions: EmotionKey[]; audioUris: string[]; questions: string[]; intensity?: number; diaryId?: number; date?: string };
  DiaryDetail: { diaryId: number };
  AudioReflection: undefined;
  EmotionTrend: undefined;
  MoodAnalysis: undefined;
  EmotionGuide: undefined;
  WeeklyReport: { weekStartDate?: string };
  ReportHistory: undefined;
  DiarySearch: undefined;
  DiaryComplete: { primaryEmotion: EmotionKey; streak: number };
  DiaryList: undefined;
  Subscription: { source?: string };
  TermsOfService: undefined;
  PrivacyPolicy: undefined;
};

export type TabParamList = {
  Home: undefined;
  Calendar: undefined;
  Insights: undefined;
  Settings: undefined;
};
