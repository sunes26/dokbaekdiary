import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS, EmotionKey } from '../constants/emotions';
import { Diary } from '../types';

interface EmotionCalendarProps {
  year: number;
  month: number;
  diaries: Diary[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  isNextDisabled?: boolean;
}

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

export default function EmotionCalendar({
  year,
  month,
  diaries,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  isNextDisabled,
}: EmotionCalendarProps) {
  const firstDay = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDay }, (_, i) => i);

  const currentMonthPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const diaryMap = diaries
    .filter(d => d.date.startsWith(currentMonthPrefix))
    .reduce<Record<number, Diary>>((acc, diary) => {
      const day = parseInt(diary.date.split('-')[2], 10);
      return { ...acc, [day]: diary };
    }, {});

  return (
    <View style={styles.container}>
      <View style={styles.monthHeader}>
        <TouchableOpacity onPress={onPrevMonth} style={styles.arrowButton}>
          <Ionicons name="chevron-back" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{year}년 {month}월</Text>
        <TouchableOpacity
          onPress={onNextMonth}
          disabled={isNextDisabled}
          style={[styles.arrowButton, isNextDisabled && { opacity: 0.3 }]}
        >
          <Ionicons name="chevron-forward" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.dayLabels}>
        {DAY_LABELS.map((label, i) => (
          <Text key={i} style={styles.dayLabel}>{label}</Text>
        ))}
      </View>

      <View style={styles.grid}>
        {blanks.map(b => (
          <View key={`blank-${b}`} style={styles.cell} />
        ))}
        {days.map(day => {
          const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const diary = diaryMap[day];
          const hasDiary = !!diary;
          const isSelected = selectedDate === dateStr;
          const emotionStyle = hasDiary ? EMOTION_COLORS[diary.primaryEmotion] : null;

          return (
            <View key={day} style={styles.cell}>
              <TouchableOpacity
                onPress={() => hasDiary && onSelectDate(dateStr)}
                disabled={!hasDiary}
                style={[
                  styles.dayCircle,
                  isSelected && { backgroundColor: COLORS.peach },
                  !isSelected && hasDiary && emotionStyle && { backgroundColor: emotionStyle.bg },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dayText,
                    isSelected && { color: COLORS.white, fontWeight: '700' },
                    !isSelected && hasDiary && emotionStyle && { color: emotionStyle.text, fontWeight: '700' },
                    !hasDiary && { color: COLORS.textSecondary },
                  ]}
                >
                  {day}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    </View>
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
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  arrowButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    textAlign: 'center',
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  dayLabels: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
