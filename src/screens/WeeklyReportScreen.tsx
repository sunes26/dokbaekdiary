import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS, EmotionKey } from '../constants/emotions';
import { RootStackParamList, WeeklyReport } from '../types';
import { getOrGenerateWeeklyReport } from '../services/weeklyReportService';
import PremiumLock from '../components/PremiumLock';
import { usePremium } from '../contexts/PremiumContext';
import { useAdUnlock } from '../contexts/AdUnlockContext';
import { showRewardedAdAsync } from '../services/adService';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'WeeklyReport'>;

const DAYS_KO = ['월', '화', '수', '목', '금', '토', '일'];

function formatDateRange(start: string, end: string): string {
  const s = new Date(start + 'T00:00:00');
  const e = new Date(end + 'T00:00:00');
  return `${s.getMonth() + 1}/${s.getDate()} (월) ~ ${e.getMonth() + 1}/${e.getDate()} (일)`;
}

function formatHighlightDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS_KO[(d.getDay() + 6) % 7]}요일`;
}

export default function WeeklyReportScreen() {
  const { isPremium } = usePremium();
  const { isUnlocked, unlock } = useAdUnlock();
  const [adLoading, setAdLoading] = useState(false);

  async function handleWatchAd() {
    if (adLoading) return;
    setAdLoading(true);
    try {
      const earned = await showRewardedAdAsync();
      if (earned) unlock('weeklyReport');
    } finally {
      setAdLoading(false);
    }
  }

  if (!isPremium && !isUnlocked('weeklyReport')) {
    return <PremiumLock locked fullScreen message="주간 리포트는 프리미엄 전용이에요" onWatchAd={handleWatchAd} adLoading={adLoading}><View /></PremiumLock>;
  }

  return <WeeklyReportContent />;
}

function WeeklyReportContent() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadReport();
    }, [])
  );

  async function loadReport() {
    try {
      setLoading(true);
      setError(null);
      const data = await getOrGenerateWeeklyReport(route.params?.weekStartDate);
      setReport(data);
    } catch (err: unknown) {
      setError('리포트를 생성하는 중 오류가 발생했어요.');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.peachDark} />
        <Text style={styles.loadingText}>주간 리포트를 준비하고 있어요...</Text>
      </View>
    );
  }

  if (error || !report) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>{error || '리포트를 불러올 수 없어요.'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadReport}>
          <Text style={styles.retryText}>다시 시도</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>주간 감정 리포트</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {/* Date Range */}
        <Text style={styles.dateRange}>
          {formatDateRange(report.weekStartDate, report.weekEndDate)}
        </Text>

        {/* ① 이번 주 감정 요약 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>이번 주 감정 요약</Text>
          <View style={styles.emotionFlowRow}>
            {report.emotionFlow.map((item, i) => (
              <View key={i} style={styles.emotionFlowItem}>
                <Text style={styles.dayLabel}>{DAYS_KO[i]}</Text>
                {item.emotion ? (
                  <View style={[styles.emotionDot, { backgroundColor: EMOTION_COLORS[item.emotion].bg }]}>
                    <Image
                      source={EMOTION_COLORS[item.emotion].icon}
                      style={styles.emotionIcon}
                      resizeMode="contain"
                    />
                  </View>
                ) : (
                  <View style={[styles.emotionDot, styles.emptyDot]}>
                    <Text style={styles.emptyDotText}>-</Text>
                  </View>
                )}
                {item.emotion && (
                  <Text style={[styles.emotionLabel, { color: EMOTION_COLORS[item.emotion].text }]}>
                    {item.emotion}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* ② AI 분석 코멘트 */}
        <View style={styles.aiCard}>
          <View style={styles.aiCardHeader}>
            <Ionicons name="sparkles" size={16} color={COLORS.white} />
            <Text style={styles.aiCardTitle}>AI 분석</Text>
          </View>
          <Text style={styles.aiCardText}>{report.aiAnalysis}</Text>
        </View>

        {/* ③ 이번 주 하이라이트 */}
        {(report.highlightBest || report.highlightWorst) && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>이번 주 하이라이트</Text>
            <View style={styles.highlightRow}>
              {report.highlightBest && (
                <View style={[styles.highlightCard, styles.highlightBest]}>
                  <Text style={styles.highlightEmoji}>☀️</Text>
                  <Text style={styles.highlightLabel}>가장 좋았던 순간</Text>
                  <Text style={styles.highlightDate}>
                    {formatHighlightDate(report.highlightBest.date)}
                  </Text>
                  <Text style={styles.highlightExcerpt} numberOfLines={3}>
                    "{report.highlightBest.excerpt}"
                  </Text>
                </View>
              )}
              {report.highlightWorst && (
                <View style={[styles.highlightCard, styles.highlightWorst]}>
                  <Text style={styles.highlightEmoji}>🌧️</Text>
                  <Text style={styles.highlightLabel}>가장 힘들었던 순간</Text>
                  <Text style={styles.highlightDate}>
                    {formatHighlightDate(report.highlightWorst.date)}
                  </Text>
                  <Text style={styles.highlightExcerpt} numberOfLines={3}>
                    "{report.highlightWorst.excerpt}"
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* ④ 다음 주를 위한 AI 한마디 */}
        <View style={styles.adviceCard}>
          <View style={styles.adviceHeader}>
            <Text style={styles.adviceEmoji}>🌱</Text>
            <Text style={styles.adviceTitle}>다음 주를 위한 한마디</Text>
          </View>
          <Text style={styles.adviceText}>{report.aiAdvice}</Text>
        </View>

        {/* ⑤ 이번 주 숫자 */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>이번 주 숫자</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="document-text" size={20} color={COLORS.peachDark} />
              <Text style={styles.statValue}>{report.stats.daysRecorded}/7일</Text>
              <Text style={styles.statLabel}>작성 일수</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              {report.stats.topEmotion ? (
                <Image
                  source={EMOTION_COLORS[report.stats.topEmotion].icon}
                  style={styles.statEmotionIcon}
                  resizeMode="contain"
                />
              ) : (
                <Ionicons name="help-circle" size={20} color={COLORS.textSecondary} />
              )}
              <Text style={styles.statValue}>
                {report.stats.topEmotion || '-'}
              </Text>
              <Text style={styles.statLabel}>주요 감정</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="flame" size={20} color="#E8825A" />
              <Text style={styles.statValue}>{report.stats.streak}일</Text>
              <Text style={styles.statLabel}>연속 기록</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.appBg,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.appBg,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: COLORS.peach,
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  retryText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  dateRange: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  // Cards
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 20,
  },
  // ① Emotion Flow
  emotionFlowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  emotionFlowItem: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  emotionDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyDot: {
    backgroundColor: COLORS.borderLight,
  },
  emptyDotText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  emotionIcon: {
    width: 22,
    height: 22,
  },
  emotionLabel: {
    fontSize: 9,
    fontWeight: '600',
  },
  // ② AI Card
  aiCard: {
    backgroundColor: COLORS.peach,
    borderRadius: 24,
    padding: 24,
  },
  aiCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  aiCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  aiCardText: {
    fontSize: 14,
    color: COLORS.white,
    lineHeight: 22,
  },
  // ③ Highlights
  highlightRow: {
    flexDirection: 'row',
    gap: 12,
  },
  highlightCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  highlightBest: {
    backgroundColor: '#FDF3DB',
  },
  highlightWorst: {
    backgroundColor: '#E4EBEF',
  },
  highlightEmoji: {
    fontSize: 20,
  },
  highlightLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  highlightDate: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  highlightExcerpt: {
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  // ④ Advice
  adviceCard: {
    backgroundColor: COLORS.peachLight,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  adviceEmoji: {
    fontSize: 18,
  },
  adviceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  adviceText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  // ⑤ Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.borderLight,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  statEmotionIcon: {
    width: 22,
    height: 22,
  },
});
