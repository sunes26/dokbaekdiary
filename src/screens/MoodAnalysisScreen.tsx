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
import Svg, { Path, Circle, Line, Text as SvgText, G } from 'react-native-svg';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS, EMOTION_KEYS, EmotionKey } from '../constants/emotions';
import { RootStackParamList, Diary } from '../types';
import { getAllDiaries } from '../services/diaryDatabase';
import { toISODateString } from '../utils/date';
import LoadErrorView from '../components/LoadErrorView';
import PremiumLock from '../components/PremiumLock';
import { usePremium } from '../contexts/PremiumContext';
import { useAdUnlock } from '../contexts/AdUnlockContext';
import { showRewardedAdAsync } from '../services/adService';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const POSITIVE: EmotionKey[] = ['기쁨', '평온'];
const NEGATIVE: EmotionKey[] = ['불안', '슬픔', '분노'];
const NEUTRAL: EmotionKey[] = ['피로'];

// Simple Korean word extraction (filter short/common words)
const STOP_WORDS = new Set([
  '그리고', '하지만', '그래서', '그런데', '때문에', '것이', '있다', '없다',
  '하다', '되다', '이다', '있는', '없는', '했다', '된다', '같다', '오늘',
  '내일', '어제', '정말', '너무', '매우', '조금', '많이', '그냥', '좀',
]);

function extractKeywords(texts: string[], maxCount: number = 5): string[] {
  const freq: Record<string, number> = {};
  for (const text of texts) {
    const words = text.replace(/[.,!?~\n]/g, ' ').split(/\s+/);
    for (const w of words) {
      if (w.length >= 2 && !STOP_WORDS.has(w)) {
        freq[w] = (freq[w] || 0) + 1;
      }
    }
  }
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxCount)
    .map(([word]) => word);
}

function getEmotionCategory(e: EmotionKey): 'pos' | 'neu' | 'neg' {
  if (POSITIVE.includes(e)) return 'pos';
  if (NEGATIVE.includes(e)) return 'neg';
  return 'neu';
}

export default function MoodAnalysisScreen() {
  const navigation = useNavigation<Nav>();
  const { isPremium } = usePremium();
  const { isUnlocked, unlock } = useAdUnlock();
  const [adLoading, setAdLoading] = useState(false);
  const [allDiaries, setAllDiaries] = useState<Diary[]>([]);
  const [loadError, setLoadError] = useState(false);

  async function handleWatchAd() {
    if (adLoading) return;
    setAdLoading(true);
    try {
      const earned = await showRewardedAdAsync();
      if (earned) unlock('moodAnalysis');
    } finally {
      setAdLoading(false);
    }
  }

  function loadData() {
    setLoadError(false);
    getAllDiaries().then(setAllDiaries).catch(() => setLoadError(true));
  }

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const today = toISODateString(new Date());
  const todayDiaries = allDiaries.filter((d) => d.date === today);
  const recentDiary = todayDiaries[0] || allDiaries[0];
  const recent7 = allDiaries.slice(0, 7);

  const isEmpty = allDiaries.length === 0;

  // Primary emotion & intensity
  const primaryEmotion: EmotionKey = recentDiary?.primaryEmotion || '평온';
  const intensity = recentDiary?.intensity || 3;
  const emotionStyle = EMOTION_COLORS[primaryEmotion];

  // Emotion combinations (from most recent diary's emotions array)
  const combinations: EmotionKey[] = recentDiary?.emotions?.slice(0, 2) || [primaryEmotion];
  const comboText = generateComboText(combinations);

  // Keywords from recent diaries
  const keywords = extractKeywords(
    recent7.map((d) => d.text),
    5
  );

  // Balance (positive / neutral / negative)
  const balance = computeBalance(recent7);

  // Intensity history (last 7)
  const intensityHistory = recent7
    .slice()
    .reverse()
    .map((d) => d.intensity);

  // Intensity comment
  const intensityComment = generateIntensityComment(intensityHistory);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>오늘의 무드 딥다이브</Text>
        <View style={{ width: 32 }} />
      </View>

      {loadError && isEmpty ? (
        <LoadErrorView onRetry={loadData} />
      ) : isEmpty ? (
        <View style={styles.emptyState}>
          <Ionicons name="heart-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>아직 기록이 부족해요</Text>
          <Text style={styles.emptySubtext}>일기를 작성하면 오늘의 감정을 볼 수 있어요</Text>
        </View>
      ) : (
        <>
          {/* 1. Today's Primary Emotion + Intensity */}
          <View style={styles.primaryCard}>
            <Text style={styles.primaryLabel}>오늘 가장 짙었던 감정</Text>
            <View style={[styles.primaryIconCircle, { backgroundColor: emotionStyle.bg }]}>
              <Image source={emotionStyle.icon} style={styles.primaryIcon} resizeMode="contain" />
            </View>
            <Text style={[styles.primaryName, { color: emotionStyle.text }]}>
              {primaryEmotion}
            </Text>
            {/* Intensity gauge */}
            <Text style={styles.intensityLabel}>감정의 강도 (Level {intensity})</Text>
            <View style={styles.intensityRow}>
              {[1, 2, 3, 4, 5].map((level) => (
                <View
                  key={level}
                  style={[
                    styles.intensityBar,
                    {
                      backgroundColor:
                        level <= intensity ? emotionStyle.bg : '#F0F0F0',
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {/* 2 & 3: Balance + Combo side by side */}
          <View style={styles.gridRow}>
            {/* Balance - SVG Donut */}
            <View style={styles.gridHalfCard}>
              <Text style={styles.gridHalfTitle}>감정 밸런스</Text>
              <View style={styles.donutContainer}>
                <BalanceDonut balance={balance} />
              </View>
              <View style={styles.balanceLegend}>
                <BalanceLegendItem label="긍정" pct={balance.pos} color={EMOTION_COLORS['기쁨'].bg} />
                <BalanceLegendItem label="중립" pct={balance.neu} color={EMOTION_COLORS['피로'].bg} />
                <BalanceLegendItem label="부정" pct={balance.neg} color={EMOTION_COLORS['불안'].bg} />
              </View>
            </View>

            {/* Emotion Combo */}
            <PremiumLock locked={!isPremium && !isUnlocked('moodAnalysis')} onWatchAd={handleWatchAd} adLoading={adLoading} message="감정 조합 분석은 프리미엄 전용이에요">
              <View style={styles.gridHalfCard}>
                <Text style={styles.gridHalfTitle}>주요 감정 조합</Text>
                <View style={styles.comboIcons}>
                  {combinations.map((emo, idx) => (
                    <View
                      key={emo}
                      style={[
                        styles.comboIcon,
                        { backgroundColor: EMOTION_COLORS[emo].bg, marginLeft: idx > 0 ? -10 : 0 },
                      ]}
                    >
                      <Image source={EMOTION_COLORS[emo].icon} style={styles.comboIconImg} resizeMode="contain" />
                    </View>
                  ))}
                </View>
                <Text style={styles.comboText}>{comboText}</Text>
              </View>
            </PremiumLock>
          </View>

          {/* 4. Keywords */}
          {keywords.length > 0 && (
            <PremiumLock locked={!isPremium && !isUnlocked('moodAnalysis')} onWatchAd={handleWatchAd} adLoading={adLoading} message="키워드 분석은 프리미엄 전용이에요">
              <View style={styles.keywordCard}>
                <View style={styles.keywordHeader}>
                  <Ionicons name="document-text-outline" size={16} color={COLORS.peachDark} />
                  <Text style={styles.keywordTitle}>오늘의 키워드</Text>
                </View>
                <View style={styles.keywordTags}>
                  {keywords.map((kw) => (
                    <View key={kw} style={styles.keywordTag}>
                      <Text style={styles.keywordTagText}>#{kw}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </PremiumLock>
          )}

          {/* 5. Intensity History - SVG Line Chart */}
          {intensityHistory.length >= 2 && (
            <PremiumLock locked={!isPremium && !isUnlocked('moodAnalysis')} onWatchAd={handleWatchAd} adLoading={adLoading} message="감정 강도 차트는 프리미엄 전용이에요">
              <View style={styles.intensityCard}>
                <View style={styles.keywordHeader}>
                  <Ionicons name="pulse-outline" size={16} color={COLORS.peachDark} />
                  <Text style={styles.keywordTitle}>최근 감정 강도</Text>
                </View>
                <Text style={styles.intensityComment}>{intensityComment}</Text>
                <IntensityLineChart history={intensityHistory} />
              </View>
            </PremiumLock>
          )}
        </>
      )}
    </ScrollView>
  );
}

function BalanceDonut({ balance }: { balance: { pos: number; neu: number; neg: number; score: number } }) {
  const size = 90;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;

  const segments = [
    { pct: balance.pos, color: EMOTION_COLORS['기쁨'].bg },
    { pct: balance.neu, color: EMOTION_COLORS['피로'].bg },
    { pct: balance.neg, color: EMOTION_COLORS['불안'].bg },
  ].filter(s => s.pct > 0);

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
      {segments.map((seg, i) => {
        const angle = (seg.pct / 100) * 360;
        const endAngle = startAngle + angle;
        const adjustedEnd = segments.length === 1 ? startAngle + 359.99 : endAngle;
        const path = describeArc(startAngle, adjustedEnd);
        startAngle = endAngle;
        return (
          <Path
            key={i}
            d={path}
            stroke={seg.color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
          />
        );
      })}
      <SvgText
        x={cx}
        y={cy + 2}
        textAnchor="middle"
        fontSize={18}
        fontWeight="800"
        fill={COLORS.textPrimary}
      >
        {balance.score}
      </SvgText>
      <SvgText
        x={cx}
        y={cy + 16}
        textAnchor="middle"
        fontSize={8}
        fontWeight="600"
        fill={COLORS.textSecondary}
      >
        균형점수
      </SvgText>
    </Svg>
  );
}

function IntensityLineChart({ history }: { history: number[] }) {
  const chartWidth = 280;
  const chartHeight = 100;
  const paddingX = 30;
  const paddingY = 10;
  const plotWidth = chartWidth - paddingX * 2;
  const plotHeight = chartHeight - paddingY * 2;

  const points = history.map((val, i) => ({
    x: paddingX + (i / (history.length - 1)) * plotWidth,
    y: paddingY + plotHeight - ((val - 1) / 4) * plotHeight,
  }));

  // Smooth curve path
  let pathD = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const cpx = (points[i - 1].x + points[i].x) / 2;
    pathD += ` C ${cpx} ${points[i - 1].y}, ${cpx} ${points[i].y}, ${points[i].x} ${points[i].y}`;
  }

  // Area fill path
  const areaD = pathD + ` L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`;

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={chartWidth} height={chartHeight + 24}>
        {/* Area fill */}
        <Path d={areaD} fill={COLORS.peachLight} opacity={0.6} />
        {/* Line */}
        <Path d={pathD} stroke={COLORS.peachDark} strokeWidth={2.5} fill="none" />
        {/* Dots */}
        {points.map((p, i) => (
          <G key={i}>
            <Circle
              cx={p.x}
              cy={p.y}
              r={i === points.length - 1 ? 5 : 3.5}
              fill={COLORS.peachDark}
              stroke={COLORS.white}
              strokeWidth={i === points.length - 1 ? 2 : 0}
            />
            <SvgText
              x={p.x}
              y={chartHeight + 12}
              textAnchor="middle"
              fontSize={9}
              fontWeight="600"
              fill={COLORS.textSecondary}
            >
              {i === points.length - 1 ? '오늘' : `${points.length - 1 - i}일전`}
            </SvgText>
          </G>
        ))}
      </Svg>
    </View>
  );
}

function BalanceLegendItem({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <View style={styles.balanceLegendItem}>
      <View style={[styles.balanceLegendDot, { backgroundColor: color }]} />
      <Text style={styles.balanceLegendText}>{label} {pct}%</Text>
    </View>
  );
}

function generateComboText(combos: EmotionKey[]): string {
  if (combos.length < 2) return `${combos[0]} 감정이 주를 이루고 있어요.`;
  const map: Record<string, string> = {
    '기쁨+피로': '바쁘지만 보람 있는 하루!',
    '기쁨+평온': '행복하고 여유로운 하루네요!',
    '피로+불안': '많이 지치셨을 거예요. 쉬어가세요.',
    '슬픔+불안': '힘든 시간이지만 곧 나아질 거예요.',
    '기쁨+불안': '설레면서도 긴장되는 하루였군요!',
    '평온+피로': '차분하지만 에너지가 필요해요.',
  };
  const key1 = `${combos[0]}+${combos[1]}`;
  const key2 = `${combos[1]}+${combos[0]}`;
  return map[key1] || map[key2] || `${combos[0]}과 ${combos[1]}이 함께 나타났어요.`;
}

function computeBalance(diaries: Diary[]): { pos: number; neu: number; neg: number; score: number } {
  if (diaries.length === 0) return { pos: 34, neu: 33, neg: 33, score: 50 };
  let pos = 0, neu = 0, neg = 0;
  diaries.forEach((d) => {
    const cat = getEmotionCategory(d.primaryEmotion);
    if (cat === 'pos') pos++;
    else if (cat === 'neu') neu++;
    else neg++;
  });
  const total = diaries.length;
  const posPct = Math.round((pos / total) * 100);
  const neuPct = Math.round((neu / total) * 100);
  const negPct = 100 - posPct - neuPct;
  // Score: higher when more positive, max 100
  const score = Math.min(100, Math.round(posPct * 1.2 + neuPct * 0.5));
  return { pos: posPct, neu: neuPct, neg: negPct, score };
}

function generateIntensityComment(history: number[]): string {
  if (history.length < 2) return '';
  const avg = history.reduce((a, b) => a + b, 0) / history.length;
  const recent = history[history.length - 1];
  const range = Math.max(...history) - Math.min(...history);

  if (range <= 1) return '이번 주, 감정의 기복이 꽤 잔잔한 편이에요.';
  if (recent > avg + 0.5) return '최근 감정이 조금 강해지고 있어요. 마음을 돌봐주세요.';
  if (recent < avg - 0.5) return '감정이 차분해지고 있어요. 안정적인 흐름이네요.';
  return '감정 강도가 다양하게 변화하고 있어요.';
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.diaryBg,
  },
  content: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    paddingTop: 48,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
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

  // Primary Emotion Card
  primaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 32,
    margin: 24,
    marginBottom: 0,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  primaryLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 20,
  },
  primaryIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryIcon: {
    width: 44,
    height: 44,
  },
  primaryName: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 20,
  },
  intensityLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  intensityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  intensityBar: {
    width: 40,
    height: 10,
    borderRadius: 5,
  },

  // Grid Row (Balance + Combo)
  gridRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    marginTop: 16,
  },
  gridHalfCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  gridHalfTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 16,
  },

  donutContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  balanceLegend: {
    gap: 4,
    alignItems: 'flex-start',
  },
  balanceLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  balanceLegendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  balanceLegendText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },

  // Combo
  comboIcons: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  comboIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    borderWidth: 2,
    borderColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  comboIconImg: {
    width: 22,
    height: 22,
  },
  comboText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 16,
  },

  // Keywords
  keywordCard: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 24,
    marginHorizontal: 24,
    marginTop: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  keywordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  keywordTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  keywordTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  keywordTag: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COLORS.diaryBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  keywordTagText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },

  // Intensity Chart
  intensityCard: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 24,
    marginHorizontal: 24,
    marginTop: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  intensityComment: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 20,
  },
});
