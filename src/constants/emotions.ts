export type EmotionKey = '기쁨' | '평온' | '피로' | '불안' | '슬픔' | '분노';

export interface EmotionStyle {
  bg: string;
  text: string;
  emoji: string;
  adjective: string;
  icon: number;
}

export const EMOTION_COLORS: Record<EmotionKey, EmotionStyle> = {
  '기쁨': { bg: '#FDF3DB', text: '#D4A373', emoji: '☀️', adjective: '기쁜', icon: require('../../assets/emotions/joy.png') },
  '평온': { bg: '#E7F0E6', text: '#8BA888', emoji: '🍃', adjective: '평온한', icon: require('../../assets/emotions/calm.png') },
  '피로': { bg: '#E4EBEF', text: '#869BAE', emoji: '😔', adjective: '피곤한', icon: require('../../assets/emotions/tired.png') },
  '불안': { bg: '#FAEDDF', text: '#D49A73', emoji: '😰', adjective: '불안한', icon: require('../../assets/emotions/anxiety.png') },
  '슬픔': { bg: '#EFEAF4', text: '#9A8AA6', emoji: '😢', adjective: '슬픈', icon: require('../../assets/emotions/sadness.png') },
  '분노': { bg: '#FCEAE8', text: '#D47E7A', emoji: '😤', adjective: '화가 난', icon: require('../../assets/emotions/anger.png') },
};

export const EMOTION_KEYS: EmotionKey[] = ['기쁨', '평온', '피로', '불안', '슬픔', '분노'];
