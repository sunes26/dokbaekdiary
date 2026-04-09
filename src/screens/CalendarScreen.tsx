import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, Image, StyleSheet, TouchableOpacity, ImageSourcePropType, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS, EMOTION_KEYS, EmotionKey } from '../constants/emotions';
import { RootStackParamList, Diary } from '../types';
import { getDiariesByMonth } from '../services/diaryDatabase';
import EmotionCalendar from '../components/EmotionCalendar';
import EmotionTag from '../components/EmotionTag';
import { logWarn } from '../utils/logger';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function CalendarScreen() {
  const navigation = useNavigation<Nav>();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [emotionFilter, setEmotionFilter] = useState<EmotionKey | null>(null);

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  function goToPrevMonth() {
    setSelectedDate(null);
    if (month === 1) {
      setYear(y => y - 1);
      setMonth(12);
    } else {
      setMonth(m => m - 1);
    }
  }

  function goToNextMonth() {
    if (isCurrentMonth) return;
    setSelectedDate(null);
    if (month === 12) {
      setYear(y => y + 1);
      setMonth(1);
    } else {
      setMonth(m => m + 1);
    }
  }

  async function loadDiaries() {
    setIsLoading(true);
    try {
      const data = await getDiariesByMonth(year, month);
      setDiaries(data);
    } catch (err) {
      logWarn('Calendar', 'Failed to load diaries', err);
    } finally {
      setIsLoading(false);
    }
  }

  // 화면 포커스 시 + 월 변경 시 데이터 로드
  useFocusEffect(
    useCallback(() => {
      loadDiaries();
    }, [year, month])
  );

  const filteredDiaries = emotionFilter
    ? diaries.filter(d => d.primaryEmotion === emotionFilter)
    : diaries;

  const selectedDiary = diaries.find(d => d.date === selectedDate);

  // Top 3 emotions this month (based on filtered)
  const topEmotions = useMemo(() => {
    const emotionCounts: Partial<Record<EmotionKey, number>> = {};
    filteredDiaries.forEach(d => {
      const e = d.primaryEmotion;
      emotionCounts[e] = (emotionCounts[e] || 0) + 1;
    });
    return Object.entries(emotionCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([emotion]) => emotion as EmotionKey);
  }, [filteredDiaries]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>감정 캘린더</Text>
          <Text style={styles.subtitle}>기록된 날짜를 탭하여 감정을 확인하세요.</Text>
        </View>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={() => navigation.navigate('DiaryList')}
          >
            <Ionicons name="list" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.searchBtn}
            onPress={() => navigation.navigate('DiarySearch')}
          >
            <Ionicons name="search" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Emotion Filter */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, !emotionFilter && styles.filterChipActive]}
          onPress={() => setEmotionFilter(null)}
        >
          <Text style={[styles.filterChipText, !emotionFilter && styles.filterChipTextActive]}>전체</Text>
        </TouchableOpacity>
        {EMOTION_KEYS.map((emo) => {
          const isActive = emotionFilter === emo;
          return (
            <TouchableOpacity
              key={emo}
              style={[
                styles.filterChip,
                isActive && { backgroundColor: EMOTION_COLORS[emo].bg, borderColor: EMOTION_COLORS[emo].bg },
              ]}
              onPress={() => setEmotionFilter(isActive ? null : emo)}
            >
              <Image source={EMOTION_COLORS[emo].icon} style={styles.filterIcon} resizeMode="contain" />
              <Text style={[styles.filterChipText, isActive && { color: EMOTION_COLORS[emo].text }]}>{emo}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <EmotionCalendar
        year={year}
        month={month}
        diaries={filteredDiaries}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onPrevMonth={goToPrevMonth}
        onNextMonth={goToNextMonth}
        isNextDisabled={isCurrentMonth}
      />

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={COLORS.peach} />
        </View>
      )}

      {!isLoading && filteredDiaries.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="calendar-outline" size={40} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>이번 달에는 기록이 없어요</Text>
          <Text style={styles.emptySubtext}>새로운 일기를 남겨보세요</Text>
        </View>
      )}

      {/* Selected diary preview */}
      {selectedDiary && (
        <TouchableOpacity
          style={styles.previewCard}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('DiaryDetail', { diaryId: selectedDiary.id })}
        >
          <Text style={styles.previewDate}>
            {month}월 {parseInt(selectedDiary.date.split('-')[2], 10)}일
          </Text>
          <View style={styles.emotionRow}>
            <EmotionTag emotion={selectedDiary.primaryEmotion} />
          </View>
          <Text style={styles.previewSummary}>
            {EMOTION_COLORS[selectedDiary.primaryEmotion]?.adjective || selectedDiary.primaryEmotion} 감정으로 하루를 마무리 했어요.
          </Text>
          <View style={styles.divider} />
          <Text style={styles.previewText} numberOfLines={3}>{selectedDiary.text}</Text>
          <Text style={styles.previewMore}>자세히 보기 →</Text>
        </TouchableOpacity>
      )}

      {/* Top emotions this month */}
      {topEmotions.length > 0 && (
        <View style={styles.topSection}>
          <Text style={styles.topTitle}>이번 달 감정 Top {topEmotions.length}</Text>
          <View style={styles.topRow}>
            {topEmotions.map((emotion, i) => {
              const es = EMOTION_COLORS[emotion];
              return (
                <View key={i} style={styles.topItem}>
                  <View style={[styles.topCircle, { backgroundColor: es.bg }]}>
                    <Image source={es.icon} style={styles.topIcon} resizeMode="contain" />
                  </View>
                  <Text style={styles.topLabel}>{emotion}</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.appBg,
  },
  content: {
    padding: 24,
    paddingTop: 48,
    paddingBottom: 100,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 4,
  },
  filterChipActive: {
    backgroundColor: COLORS.peach,
    borderColor: COLORS.peach,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.white,
  },
  filterIcon: {
    width: 16,
    height: 16,
  },
  previewCard: {
    marginTop: 24,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  previewDate: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.peachDark,
    marginBottom: 8,
  },
  emotionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  previewSummary: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 22,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.peachLight,
    marginBottom: 16,
  },
  previewText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  previewMore: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.peachDark,
    marginTop: 12,
    textAlign: 'right',
  },
  topSection: {
    marginTop: 24,
    backgroundColor: COLORS.peachLight,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
    marginBottom: 20,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  topItem: {
    alignItems: 'center',
    gap: 8,
  },
  topCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  topIcon: {
    width: 36,
    height: 36,
  },
  topLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.tabInactive,
    marginTop: 4,
  },
});
