import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Path, Circle, G, Text as SvgText } from 'react-native-svg';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS, EMOTION_KEYS, EmotionKey } from '../constants/emotions';
import { RootStackParamList, Diary } from '../types';
import { getAllDiaries } from '../services/diaryDatabase';
import { toISODateString } from '../utils/date';
import LoadErrorView from '../components/LoadErrorView';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Period = '7d' | '30d' | 'all';

const DAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];
const POSITIVE_EMOTIONS: EmotionKey[] = ['기쁨', '평온'];

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function getDateNDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return toISODateString(d);
}

export default function EmotionTrendScreen() {
  const navigation = useNavigation<Nav>();
  const [period, setPeriod] = useState<Period>('7d');
  const [allDiaries, setAllDiaries] = useState<Diary[]>([]);
  const [loadError, setLoadError] = useState(false);

  function loadData() {
    setLoadError(false);
    getAllDiaries().then(setAllDiaries).catch(() => setLoadError(true));
  }

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const filtered = allDiaries.filter((d) => {
    if (period === 'all') return true;
    const days = period === '7d' ? 7 : 30;
    return d.date >= getDateNDaysAgo(days);
  });

  const isEmpty = filtered.length === 0;

  // Stats
  const emotionCounts = Object.fromEntries(EMOTION_KEYS.map(k => [k, 0])) as Record<EmotionKey, number>;
  filtered.forEach((d) => emotionCounts[d.primaryEmotion]++);

  const totalCount = filtered.length;
  const topEmotion = EMOTION_KEYS.reduce((a, b) =>
    emotionCounts[a] >= emotionCounts[b] ? a : b
  );

  // AI comment (rule-based)
  const aiComment = generateComment(filtered, topEmotion, emotionCounts);

  // Timeline: last 7 entries
  const timelineDiaries = [...filtered]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7);

  // Day-of-week stats
  const dayStats = getDayOfWeekStats(filtered);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>감정 흐름</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Period Toggle */}
      <View style={styles.periodRow}>
        {([['7d', '최근 7일'], ['30d', '최근 30일'], ['all', '전체']] as [Period, string][]).map(
          ([key, label]) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.periodPill,
                  period === key && styles.periodPillActive,
                ]}
                onPress={() => setPeriod(key)}
              >
                <Text
                  style={[
                    styles.periodText,
                    period === key && styles.periodTextActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            )
        )}
      </View>

      {loadError && allDiaries.length === 0 ? (
        <LoadErrorView onRetry={loadData} />
      ) : isEmpty ? (
        <View style={styles.emptyState}>
          <Ionicons name="analytics-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>아직 기록이 부족해요</Text>
          <Text style={styles.emptySubtext}>일기를 작성하면 감정 흐름를 볼 수 있어요</Text>
        </View>
      ) : (
        <>
          {/* AI Comment */}
          <View style={styles.aiCard}>
            <View style={styles.aiIconRow}>
              <Ionicons name="sparkles" size={18} color={COLORS.peachDark} />
              <Text style={styles.aiLabel}>AI 분석</Text>
            </View>
            <Text style={styles.aiText}>{aiComment}</Text>
          </View>

          {/* Emotion Flow Timeline */}
          <Text style={styles.sectionTitle}>감정 흐름</Text>
          <View style={styles.timelineContainer}>
            {timelineDiaries.map((d, i) => {
              const emotionStyle = EMOTION_COLORS[d.primaryEmotion];
              return (
                <View key={d.id} style={styles.timelineDotCol}>
                  <View style={[styles.timelineDot, { backgroundColor: emotionStyle.bg }]}>
                    <Image source={emotionStyle.icon} style={styles.timelineIcon} resizeMode="contain" />
                  </View>
                  {i < timelineDiaries.length - 1 && (
                    <View style={styles.timelineLine} />
                  )}
                  <Text style={styles.timelineDate}>{formatDate(d.date)}</Text>
                </View>
              );
            })}
          </View>

          {/* Emotion Distribution - Donut Chart */}
          <Text style={styles.sectionTitle}>감정 분포</Text>
          <View style={styles.distCard}>
            <View style={styles.donutChartContainer}>
              <DonutChart emotionCounts={emotionCounts} totalCount={totalCount} />
            </View>
            {/* Legend */}
            <View style={styles.legendGrid}>
              {EMOTION_KEYS.filter((k) => emotionCounts[k] > 0).map((k) => {
                const pct = Math.round((emotionCounts[k] / totalCount) * 100);
                return (
                  <View key={k} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: EMOTION_COLORS[k].bg }]} />
                    <Text style={styles.legendText}>
                      {k} {pct}%
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Day of Week Chart - SVG */}
          <Text style={styles.sectionTitle}>요일별 감정</Text>
          <View style={styles.dayChartCard}>
            <DayOfWeekChart dayStats={dayStats} />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function DonutChart({ emotionCounts, totalCount }: { emotionCounts: Record<EmotionKey, number>; totalCount: number }) {
  const size = 160;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = EMOTION_KEYS.filter(k => emotionCounts[k] > 0);
  let startAngle = -90;

  function describeArc(start: number, end: number): string {
    const startRad = (start * Math.PI) / 180;
    const endRad = (end * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);
    const largeArc = end - start > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
  }

  return (
    <Svg width={size} height={size}>
      {segments.map((k) => {
        const pct = emotionCounts[k] / totalCount;
        const angle = pct * 360;
        const endAngle = startAngle + angle;
        // Prevent rendering full circle arc issue
        const adjustedEnd = segments.length === 1 ? startAngle + 359.99 : endAngle;
        const path = describeArc(startAngle, adjustedEnd);
        startAngle = endAngle;
        return (
          <Path
            key={k}
            d={path}
            stroke={EMOTION_COLORS[k].bg}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
          />
        );
      })}
      <SvgText
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        fontSize={22}
        fontWeight="800"
        fill={COLORS.textPrimary}
      >
        {totalCount}
      </SvgText>
      <SvgText
        x={cx}
        y={cy + 14}
        textAnchor="middle"
        fontSize={10}
        fontWeight="600"
        fill={COLORS.textSecondary}
      >
        총 기록
      </SvgText>
    </Svg>
  );
}

function DayOfWeekChart({ dayStats }: { dayStats: { day: string; count: number; topEmotion: EmotionKey | null }[] }) {
  const chartWidth = 300;
  const chartHeight = 140;
  const barWidth = 28;
  const gap = (chartWidth - barWidth * 7) / 8;
  const maxCount = Math.max(...dayStats.map(x => x.count), 1);

  return (
    <Svg width={chartWidth} height={chartHeight + 30}>
      {dayStats.map((ds, i) => {
        const barHeight = ds.count > 0 ? (ds.count / maxCount) * chartHeight : 4;
        const x = gap + i * (barWidth + gap);
        const y = chartHeight - barHeight;
        const color = ds.topEmotion ? EMOTION_COLORS[ds.topEmotion].bg : COLORS.borderLight;
        return (
          <G key={ds.day}>
            <Path
              d={`M ${x + 8} ${y} L ${x + barWidth - 8} ${y} Q ${x + barWidth} ${y} ${x + barWidth} ${y + 8} L ${x + barWidth} ${chartHeight - 8} Q ${x + barWidth} ${chartHeight} ${x + barWidth - 8} ${chartHeight} L ${x + 8} ${chartHeight} Q ${x} ${chartHeight} ${x} ${chartHeight - 8} L ${x} ${y + 8} Q ${x} ${y} ${x + 8} ${y} Z`}
              fill={color}
            />
            <SvgText
              x={x + barWidth / 2}
              y={chartHeight + 16}
              textAnchor="middle"
              fontSize={11}
              fontWeight="600"
              fill={COLORS.textSecondary}
            >
              {ds.day}
            </SvgText>
            {ds.count > 0 && (
              <SvgText
                x={x + barWidth / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize={10}
                fontWeight="600"
                fill={COLORS.tabInactive}
              >
                {ds.count}
              </SvgText>
            )}
          </G>
        );
      })}
    </Svg>
  );
}

function generateComment(
  diaries: Diary[],
  topEmotion: EmotionKey,
  counts: Record<EmotionKey, number>
): string {
  if (diaries.length === 0) return '';
  if (diaries.length < 3) {
    return `아직 데이터가 적지만, ${EMOTION_COLORS[topEmotion].emoji} ${topEmotion} 감정이 가장 많이 기록되었어요.`;
  }

  const recent3 = diaries.slice(0, 3);
  const recentPositive = recent3.filter((d) =>
    POSITIVE_EMOTIONS.includes(d.primaryEmotion)
  ).length;
  const overallPositive = diaries.filter((d) =>
    POSITIVE_EMOTIONS.includes(d.primaryEmotion)
  ).length;
  const positiveRatio = overallPositive / diaries.length;

  let trend = '';
  if (recentPositive >= 2) {
    trend = '최근 긍정적인 감정이 많아지고 있어요!';
  } else if (recentPositive === 0) {
    trend = '최근 힘든 시간을 보내고 있는 것 같아요.';
  } else {
    trend = '감정이 다양하게 변화하고 있어요.';
  }

  let encouragement = '';
  if (positiveRatio >= 0.5) {
    encouragement = ' 전반적으로 긍정적인 흐름이에요. 계속 이 에너지를 유지해 보세요!';
  } else {
    encouragement = ' 힘든 감정도 자연스러운 거예요. 기록하는 것만으로도 큰 의미가 있답니다.';
  }

  return `${EMOTION_COLORS[topEmotion].emoji} ${topEmotion} 감정이 가장 많이 나타났어요. ${trend}${encouragement}`;
}

function getDayOfWeekStats(
  diaries: Diary[]
): { day: string; count: number; topEmotion: EmotionKey | null }[] {
  const stats: { counts: Record<EmotionKey, number>; total: number }[] = Array.from(
    { length: 7 },
    () => ({
      counts: Object.fromEntries(EMOTION_KEYS.map((k) => [k, 0])) as Record<EmotionKey, number>,
      total: 0,
    })
  );

  diaries.forEach((d) => {
    const dayIdx = new Date(d.date + 'T00:00:00').getDay();
    stats[dayIdx].counts[d.primaryEmotion]++;
    stats[dayIdx].total++;
  });

  return stats.map((s, i) => {
    const topEmotion =
      s.total > 0
        ? EMOTION_KEYS.reduce((a, b) => (s.counts[a] >= s.counts[b] ? a : b))
        : null;
    return { day: DAYS_KO[i], count: s.total, topEmotion };
  });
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  periodPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  periodPillActive: {
    backgroundColor: COLORS.peach,
    borderColor: COLORS.peach,
  },
  periodText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  periodTextActive: {
    color: COLORS.white,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.tabInactive,
  },
  aiCard: {
    backgroundColor: COLORS.peachLight,
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
  },
  aiIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  aiLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  aiText: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  // Timeline
  timelineContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginBottom: 28,
    paddingHorizontal: 8,
  },
  timelineDotCol: {
    alignItems: 'center',
    flex: 1,
  },
  timelineDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  timelineIcon: {
    width: 24,
    height: 24,
  },
  timelineLine: {
    position: 'absolute',
    top: 19,
    left: '50%',
    width: '100%',
    height: 2,
    backgroundColor: COLORS.borderLight,
    zIndex: -1,
  },
  timelineDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  // Distribution
  distCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  donutChartContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  // Day of week chart
  dayChartCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
  },
});
