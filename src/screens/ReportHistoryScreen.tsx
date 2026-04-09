import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS } from '../constants/emotions';
import { RootStackParamList, WeeklyReport } from '../types';
import { getAllWeeklyReports } from '../services/diaryDatabase';
import LoadErrorView from '../components/LoadErrorView';
import PremiumLock from '../components/PremiumLock';
import { usePremium } from '../contexts/PremiumContext';
import { useAdUnlock } from '../contexts/AdUnlockContext';
import { showRewardedAdAsync } from '../services/adService';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function formatWeekRange(start: string, end: string): string {
  const s = new Date(start + 'T00:00:00');
  const e = new Date(end + 'T00:00:00');
  return `${s.getMonth() + 1}/${s.getDate()} ~ ${e.getMonth() + 1}/${e.getDate()}`;
}

export default function ReportHistoryScreen() {
  const { isPremium } = usePremium();
  const { isUnlocked, unlock } = useAdUnlock();
  const [adLoading, setAdLoading] = useState(false);

  async function handleWatchAd() {
    if (adLoading) return;
    setAdLoading(true);
    try {
      const earned = await showRewardedAdAsync();
      if (earned) unlock('reportHistory');
    } finally {
      setAdLoading(false);
    }
  }

  if (!isPremium && !isUnlocked('reportHistory')) {
    return <PremiumLock locked fullScreen message="리포트 히스토리는 프리미엄 전용이에요" onWatchAd={handleWatchAd} adLoading={adLoading}><View /></PremiumLock>;
  }

  return <ReportHistoryContent />;
}

function ReportHistoryContent() {
  const navigation = useNavigation<Nav>();
  const [reports, setReports] = useState<WeeklyReport[]>([]);
  const [loadError, setLoadError] = useState(false);

  function loadData() {
    setLoadError(false);
    getAllWeeklyReports().then(setReports).catch(() => setLoadError(true));
  }

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>지난 리포트</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        {loadError && reports.length === 0 ? (
          <LoadErrorView onRetry={loadData} />
        ) : reports.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={48} color={COLORS.borderLight} />
            <Text style={styles.emptyText}>아직 생성된 리포트가 없어요.</Text>
            <Text style={styles.emptySubtext}>매주 월요일에 새 리포트가 준비됩니다.</Text>
          </View>
        ) : (
          reports.map((report) => (
            <TouchableOpacity
              key={report.id}
              style={styles.reportCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('WeeklyReport', {
                  weekStartDate: report.weekStartDate,
                })
              }
            >
              <View style={styles.reportLeft}>
                <Text style={styles.reportDate}>
                  {formatWeekRange(report.weekStartDate, report.weekEndDate)}
                </Text>
                <Text style={styles.reportSummary} numberOfLines={2}>
                  {report.aiAnalysis}
                </Text>
                <View style={styles.reportMeta}>
                  <Text style={styles.metaText}>
                    📝 {report.stats.daysRecorded}/7일
                  </Text>
                  {report.stats.topEmotion && (
                    <Text style={styles.metaText}>
                      {EMOTION_COLORS[report.stats.topEmotion]?.emoji} {report.stats.topEmotion}
                    </Text>
                  )}
                </View>
              </View>

              {/* Mini emotion dots */}
              <View style={styles.miniFlow}>
                {report.emotionFlow.map((item, i) => (
                  <View
                    key={i}
                    style={[
                      styles.miniDot,
                      {
                        backgroundColor: item.emotion
                          ? EMOTION_COLORS[item.emotion].bg
                          : COLORS.borderLight,
                      },
                    ]}
                  />
                ))}
              </View>

              <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.appBg,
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
    gap: 12,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 80,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  reportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 12,
  },
  reportLeft: {
    flex: 1,
    gap: 6,
  },
  reportDate: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  reportSummary: {
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  reportMeta: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  miniFlow: {
    gap: 3,
    alignItems: 'center',
  },
  miniDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
