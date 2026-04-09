import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, ScrollView, Image, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS, EmotionKey } from '../constants/emotions';
import { Diary, RootStackParamList } from '../types';
import { getAllDiaries } from '../services/diaryDatabase';
import { usePremium } from '../contexts/PremiumContext';
import { logWarn } from '../utils/logger';

type Nav = NativeStackNavigationProp<RootStackParamList>;

type Period = '7days' | 'monthly';
const PERIOD_LABELS: Record<Period, string> = {
  '7days': '최근 7일',
  'monthly': '월별',
};

function filterByPeriod(diaries: Diary[], period: Period): Diary[] {
  if (period === 'monthly') return diaries;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  cutoff.setHours(0, 0, 0, 0);
  return diaries.filter(d => new Date(d.date + 'T00:00:00') >= cutoff);
}

export default function InsightsScreen() {
  const navigation = useNavigation<Nav>();
  const { isPremium } = usePremium();
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [period, setPeriod] = useState<Period>('7days');
  const [showPicker, setShowPicker] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadData() {
    try {
      const data = await getAllDiaries();
      setDiaries(data);
    } catch (err) {
      logWarn('Insights', 'Failed to load data', err);
    }
  }

  const filtered = useMemo(() => filterByPeriod(diaries, period), [diaries, period]);

  // Bar chart data
  const weekBars = useMemo(
    () => period === 'monthly' ? getMonthlyBarData(filtered) : getDayBarData(filtered),
    [period, filtered]
  );

  // Insight percent: recorded buckets / total buckets
  const recordedBuckets = weekBars.filter(b => b > 0).length;
  const totalBuckets = weekBars.length || 1;
  const weeklyPercent = Math.round((recordedBuckets / totalBuckets) * 100);

  // Insight label
  const insightLabel = period === '7days' ? '주간 인사이트' : '월별 인사이트';

  // Top 3 emotions (filtered)
  const emotionCounts: Partial<Record<EmotionKey, number>> = {};
  filtered.forEach(d => {
    const e = d.primaryEmotion;
    emotionCounts[e] = (emotionCounts[e] || 0) + 1;
  });
  const topEmotions = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([emotion]) => emotion as EmotionKey);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>독백일기 통계</Text>
        <View style={styles.avatar}>
          <Ionicons name="person" size={20} color={COLORS.peachDark} />
        </View>
      </View>

      {/* Weekly Report Entry */}
      <TouchableOpacity
        style={styles.reportCard}
        activeOpacity={0.7}
        onPress={() => isPremium ? navigation.navigate('WeeklyReport', {}) : navigation.navigate('Subscription', { source: 'insights' })}
      >
        <View style={styles.reportCardLeft}>
          <Ionicons name="sparkles" size={18} color={COLORS.white} />
          <View>
            <Text style={styles.reportCardTitle}>주간 감정 리포트</Text>
            <Text style={styles.reportCardSub}>
              {isPremium ? 'AI가 분석한 이번 주 감정 요약' : '프리미엄 전용'}
            </Text>
          </View>
        </View>
        {!isPremium ? (
          <Ionicons name="lock-closed" size={16} color={COLORS.white} />
        ) : (
          <Ionicons name="chevron-forward" size={18} color={COLORS.white} />
        )}
      </TouchableOpacity>

      {/* Report History Link */}
      <TouchableOpacity
        style={styles.historyLink}
        activeOpacity={0.7}
        onPress={() => isPremium ? navigation.navigate('ReportHistory') : navigation.navigate('Subscription', { source: 'insights' })}
      >
        <Ionicons name="time-outline" size={14} color={COLORS.peachDark} />
        <Text style={styles.historyLinkText}>지난 리포트 보기</Text>
        {!isPremium && <Ionicons name="lock-closed" size={12} color={COLORS.peachDark} style={{ marginLeft: 4 }} />}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.periodBadge}
        activeOpacity={0.7}
        onPress={() => setShowPicker(true)}
      >
        <Text style={styles.periodText}>{PERIOD_LABELS[period]}</Text>
        <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} />
      </TouchableOpacity>

      <Modal visible={showPicker} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowPicker(false)}
        >
          <View style={styles.pickerCard}>
            {(['7days', 'monthly'] as Period[]).map(p => (
              <TouchableOpacity
                key={p}
                style={[styles.pickerItem, period === p && styles.pickerItemActive]}
                onPress={() => { setPeriod(p); setShowPicker(false); }}
              >
                <Text style={[styles.pickerText, period === p && styles.pickerTextActive]}>
                  {PERIOD_LABELS[p]}
                </Text>
                {period === p && <Ionicons name="checkmark" size={16} color={COLORS.peachDark} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Insight Card */}
      <View style={styles.insightCard}>
        <Text style={styles.insightLabel}>{insightLabel}</Text>
        <Text style={styles.insightPercent}>{weeklyPercent}%</Text>
        <View style={styles.progressBg}>
          <View style={[styles.progressFg, { width: `${weeklyPercent}%` }]} />
        </View>
      </View>

      {/* Bar Chart */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>
          {period === '7days' ? '최근 7일 기록' : '월별 기록'}
        </Text>
        <View style={styles.barsContainer}>
          {weekBars.map((h, i) => (
            <View key={i} style={styles.barWrapper}>
              <View style={[styles.bar, { height: `${Math.max(h, 5)}%` }]} />
            </View>
          ))}
        </View>
        <View style={styles.dayLabels}>
          {getBarLabels(period).map((d, i) => (
            <Text key={i} style={styles.dayLabel}>{d}</Text>
          ))}
        </View>
      </View>

      {/* Top Emotions */}
      {topEmotions.length > 0 && (
        <View style={styles.topCard}>
          <Text style={styles.chartTitle}>가장 많이 느낀 감정</Text>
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

      {diaries.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>아직 기록이 없어요. 첫 번째 일기를 남겨보세요!</Text>
        </View>
      )}
    </ScrollView>
  );
}

// 최근 7일: 일별 바
function getDayBarData(diaries: Diary[]): number[] {
  const bars = new Array(7).fill(0);
  const now = new Date();
  now.setHours(23, 59, 59, 999);

  diaries.forEach(d => {
    const diff = Math.floor((now.getTime() - new Date(d.date + 'T00:00:00').getTime()) / 86400000);
    if (diff >= 0 && diff < 7) {
      bars[6 - diff] = Math.min(100, bars[6 - diff] + 50);
    }
  });
  return bars;
}

// 월별: 실제 월 기준 집계 (최근 7개월)
function getMonthlyBarData(diaries: Diary[]): number[] {
  const counts = new Array(7).fill(0);
  const now = new Date();

  diaries.forEach(d => {
    const date = new Date(d.date + 'T00:00:00');
    const monthDiff = (now.getFullYear() - date.getFullYear()) * 12 + (now.getMonth() - date.getMonth());
    if (monthDiff >= 0 && monthDiff < 7) {
      counts[6 - monthDiff]++;
    }
  });

  const maxCount = Math.max(...counts, 1);
  return counts.map(c => Math.round((c / maxCount) * 100));
}

function getBarLabels(period: Period): string[] {
  const now = new Date();
  if (period === '7days') {
    const labels: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      labels.push(['일', '월', '화', '수', '목', '금', '토'][d.getDay()]);
    }
    return labels;
  }
  // monthly: 최근 7개월
  const labels: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setMonth(d.getMonth() - i);
    labels.push(`${d.getMonth() + 1}월`);
  }
  return labels;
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.peachLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.peachDark,
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
  },
  reportCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  reportCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
  reportCardSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-end',
    marginBottom: 16,
  },
  historyLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.peachDark,
  },
  periodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  periodText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    overflow: 'hidden',
    paddingVertical: 8,
    width: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  pickerItemActive: {
    backgroundColor: COLORS.peachLight,
  },
  pickerText: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  pickerTextActive: {
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  insightCard: {
    backgroundColor: COLORS.peach,
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
  },
  insightLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 8,
  },
  insightPercent: {
    fontSize: 40,
    fontWeight: '800',
    color: COLORS.white,
    marginBottom: 24,
  },
  progressBg: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFg: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 4,
  },
  chartCard: {
    backgroundColor: COLORS.peachLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
    marginBottom: 24,
  },
  barsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 128,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 8,
    marginBottom: 8,
  },
  barWrapper: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
  },
  bar: {
    width: '60%',
    backgroundColor: COLORS.peach,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    opacity: 0.7,
  },
  dayLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  topCard: {
    backgroundColor: COLORS.peachLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 24,
    padding: 24,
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
  emptyState: {
    marginTop: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
