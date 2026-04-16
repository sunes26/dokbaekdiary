import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';
import { Diary } from '../types';
import EmotionTag from './EmotionTag';
import { formatKoreanShortDate } from '../utils/date';

interface DiaryCardProps {
  diary: Diary;
  onPress: () => void;
}

export default function DiaryCard({ diary, onPress }: DiaryCardProps) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.date}>{formatKoreanShortDate(diary.date)}</Text>
      <View style={styles.emotionRow}>
        {diary.emotions.slice(0, 3).map((emotion, i) => (
          <EmotionTag key={emotion} emotion={emotion} size="small" />
        ))}
      </View>
      <Text style={styles.text} numberOfLines={2}>
        {diary.text}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  date: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.peachDark,
    marginBottom: 8,
  },
  emotionRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  text: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
});
