import React, { useState, useCallback, useMemo } from 'react';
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
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS, EMOTION_KEYS, EmotionKey } from '../constants/emotions';
import { RootStackParamList, Diary } from '../types';
import { getAllDiaries } from '../services/diaryDatabase';
import { EMOTION_ANALYSIS_CONFIG } from '../constants/config';
import LoadErrorView from '../components/LoadErrorView';
import PremiumLock from '../components/PremiumLock';
import { usePremium } from '../contexts/PremiumContext';
import { useAdUnlock } from '../contexts/AdUnlockContext';
import { showRewardedAdAsync } from '../services/adService';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const POSITIVE: EmotionKey[] = ['기쁨', '평온'];

// 감정 해설 사전
const EMOTION_DICTIONARY: Record<EmotionKey, {
  desc: string;
  physical: string;
  tip: string;
}> = {
  '기쁨': {
    desc: '에너지를 불어넣는 따뜻한 감정이에요.',
    physical: '입꼬리가 올라가고 가슴이 벅차오를 수 있어요.',
    tip: '이 순간을 기록해두면, 힘든 날에 큰 위로가 될 거예요.',
  },
  '평온': {
    desc: '마음이 잔잔한 호수처럼 고요한 상태예요.',
    physical: '호흡이 느려지고 근육이 이완돼요.',
    tip: '이 감정을 자주 느낄 수 있도록, 나만의 루틴을 만들어 보세요.',
  },
  '피로': {
    desc: '충분히 에너지를 썼다는 훈장 같은 감정이에요.',
    physical: '몸이 무겁고 판단력이 흐려질 수 있어요.',
    tip: '모든 것을 내려놓고 15분이라도 완전한 휴식을 취해보세요.',
  },
  '불안': {
    desc: '앞날을 대비하려는 자연스러운 방어 기제예요.',
    physical: '심장이 빨리 뛰고 어깨가 긴장될 수 있어요.',
    tip: "숨을 천천히 내쉬며 '지금 당장' 할 수 있는 작은 일에 집중해 보세요.",
  },
  '슬픔': {
    desc: '무언가를 소중히 여겼다는 증거예요.',
    physical: '눈물이 나고 가슴이 먹먹할 수 있어요.',
    tip: '억지로 괜찮은 척 하지 않아도 돼요. 충분히 느끼고 나면 나아질 거예요.',
  },
  '분노': {
    desc: '내 경계가 침범당했을 때 나타나는 보호 신호예요.',
    physical: '얼굴이 달아오르고 주먹에 힘이 들어갈 수 있어요.',
    tip: '잠시 그 자리를 벗어나 찬물 한 잔을 마셔보세요.',
  },
};

// 추천 활동
const ACTIVITIES: Record<EmotionKey, { action: string; iconName: string }> = {
  '피로': { action: '10분 온수 샤워하며 눈 감고 있기', iconName: 'cafe-outline' },
  '불안': { action: '좋아하는 향기 맡으며 호흡 3번 하기', iconName: 'sparkles-outline' },
  '슬픔': { action: '좋아하는 음악 들으며 산책하기', iconName: 'musical-notes-outline' },
  '분노': { action: '종이에 마음껏 감정 적어보기', iconName: 'create-outline' },
  '기쁨': { action: '이 기쁨을 소중한 사람에게 나눠보세요', iconName: 'heart-outline' },
  '평온': { action: '지금 이 순간을 5분만 더 즐겨보세요', iconName: 'leaf-outline' },
};

// 성찰 질문 풀
const REFLECTION_QUESTIONS = [
  '오늘 느낀 감정에 색깔을 칠한다면, 어떤 색일까요?',
  '오늘 가장 고마웠던 순간은 언제인가요?',
  '지금 내 마음을 날씨로 표현하면 어떨까요?',
  '오늘 나에게 해주고 싶은 말이 있다면?',
  '이번 주에 나를 웃게 만든 것은 무엇인가요?',
  '지금 내가 가장 필요로 하는 것은 무엇일까요?',
  '오늘 하루를 한 단어로 요약한다면?',
];

function getDailyQuestion(): string {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  return REFLECTION_QUESTIONS[dayOfYear % REFLECTION_QUESTIONS.length];
}

export default function EmotionGuideScreen() {
  const { isPremium } = usePremium();
  const { isUnlocked, unlock } = useAdUnlock();
  const [adLoading, setAdLoading] = useState(false);

  async function handleWatchAd() {
    if (adLoading) return;
    setAdLoading(true);
    try {
      const earned = await showRewardedAdAsync();
      if (earned) unlock('emotionGuide');
    } finally {
      setAdLoading(false);
    }
  }

  if (!isPremium && !isUnlocked('emotionGuide')) {
    return <PremiumLock locked fullScreen message="감정 가이드는 프리미엄 전용이에요" onWatchAd={handleWatchAd} adLoading={adLoading}><View /></PremiumLock>;
  }

  return <EmotionGuideContent />;
}

function EmotionGuideContent() {
  const navigation = useNavigation<Nav>();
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

  const isEmpty = allDiaries.length === 0;

  const { emotionCounts, topEmotions, topEmotion } = useMemo(() => {
    const counts = Object.fromEntries(EMOTION_KEYS.map(k => [k, 0])) as Record<EmotionKey, number>;
    allDiaries.forEach((d) => counts[d.primaryEmotion]++);
    const sorted = [...EMOTION_KEYS]
      .sort((a, b) => counts[b] - counts[a])
      .slice(0, 3);
    return { emotionCounts: counts, topEmotions: sorted, topEmotion: sorted[0] || '평온' as EmotionKey };
  }, [allDiaries]);

  const profileTitle = useMemo(() => generateProfileTitle(topEmotion, allDiaries), [topEmotion, allDiaries]);
  const profileDesc = useMemo(() => generateProfileDesc(topEmotion, allDiaries), [topEmotion, allDiaries]);
  const insights = useMemo(() => generateInsights(allDiaries), [allDiaries]);

  const { activityEmotions, dictEmotions } = useMemo(() => {
    const recentEmotions = allDiaries.slice(0, 3).map((d) => d.primaryEmotion);
    const needyEmotions = [...new Set(recentEmotions)].filter(
      (e) => !POSITIVE.includes(e)
    );
    const activities =
      needyEmotions.length > 0 ? needyEmotions.slice(0, 2) : [topEmotion];

    const dict = [...new Set([...needyEmotions, ...topEmotions])]
      .slice(0, 2)
      .filter((e): e is EmotionKey => EMOTION_KEYS.includes(e as EmotionKey));
    if (dict.length === 0) dict.push('평온', '기쁨');

    return { activityEmotions: activities, dictEmotions: dict };
  }, [allDiaries, topEmotion, topEmotions]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>내 감정 이해하기</Text>
        <View style={{ width: 32 }} />
      </View>

      {loadError && isEmpty ? (
        <LoadErrorView onRetry={loadData} />
      ) : isEmpty ? (
        <View style={styles.emptyState}>
          <Ionicons name="heart-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>아직 기록이 부족해요</Text>
          <Text style={styles.emptySubtext}>
            일기를 작성하면 감정 코칭을 받을 수 있어요
          </Text>
        </View>
      ) : (
        <View style={styles.body}>
          {/* 1. 나의 감정 프로필 */}
          <View style={styles.profileCard}>
            <View style={styles.profileLabelRow}>
              <Ionicons name="heart" size={18} color={COLORS.peachDark} />
              <Text style={styles.profileLabel}>나의 감정 프로필</Text>
            </View>
            <Text style={styles.profileTitle}>{profileTitle}</Text>
            <Text style={styles.profileDesc}>{profileDesc}</Text>
            <View style={styles.topEmotionTags}>
              {topEmotions
                .filter((e) => emotionCounts[e] > 0)
                .map((emo) => (
                  <View
                    key={emo}
                    style={[styles.emotionTag, { backgroundColor: EMOTION_COLORS[emo].bg }]}
                  >
                    <Image source={EMOTION_COLORS[emo].icon} style={styles.emotionTagIcon} resizeMode="contain" />
                    <Text style={[styles.emotionTagText, { color: EMOTION_COLORS[emo].text }]}>
                      {emo}
                    </Text>
                  </View>
                ))}
            </View>
          </View>

          {/* 2. 오늘의 성찰 질문 */}
          <View style={styles.reflectionCard}>
            <View style={styles.reflectionIconCircle}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.peachDark} />
            </View>
            <Text style={styles.reflectionLabel}>오늘의 성찰 질문</Text>
            <Text style={styles.reflectionQuestion}>"{getDailyQuestion()}"</Text>
          </View>

          {/* 3. 감정 패턴 인사이트 */}
          {insights.length > 0 && (
            <View>
              <View style={styles.sectionHeader}>
                <Ionicons name="compass-outline" size={18} color={COLORS.textSecondary} />
                <Text style={styles.sectionTitle}>최근 감정 패턴</Text>
              </View>
              {insights.map((insight, idx) => (
                <View key={idx} style={styles.insightRow}>
                  <View style={styles.insightDotOuter}>
                    <View style={styles.insightDotInner} />
                  </View>
                  <Text style={styles.insightText}>{insight}</Text>
                </View>
              ))}
            </View>
          )}

          {/* 4. 추천 활동 */}
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="sparkles-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.sectionTitle}>지금 필요한 작은 행동</Text>
            </View>
            {activityEmotions.map((emo) => {
              const act = ACTIVITIES[emo];
              return (
                <View key={emo} style={styles.activityRow}>
                  <View style={[styles.activityIcon, { backgroundColor: EMOTION_COLORS[emo].bg }]}>
                    <Image source={EMOTION_COLORS[emo].icon} style={styles.activityIconImg} resizeMode="contain" />
                  </View>
                  <View style={styles.activityTextCol}>
                    <Text style={[styles.activityLabel, { color: EMOTION_COLORS[emo].text }]}>
                      {emo} 회복을 위해
                    </Text>
                    <Text style={styles.activityAction}>{act.action}</Text>
                  </View>
                  <View style={styles.activityArrow}>
                    <Ionicons
                      name={act.iconName as any}
                      size={18}
                      color={COLORS.peachDark}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          {/* 5. 감정 해설 사전 */}
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="book-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.sectionTitle}>독백일기 감정 사전</Text>
            </View>
            {dictEmotions.map((emo) => {
              const dict = EMOTION_DICTIONARY[emo];
              return (
                <View key={emo} style={styles.dictCard}>
                  <View style={styles.dictHeader}>
                    <View
                      style={[styles.dictEmoBadge, { backgroundColor: EMOTION_COLORS[emo].bg }]}
                    >
                      <Image source={EMOTION_COLORS[emo].icon} style={styles.dictEmoIcon} resizeMode="contain" />
                      <Text style={[styles.dictEmoText, { color: EMOTION_COLORS[emo].text }]}>
                        {emo}
                      </Text>
                    </View>
                    <Text style={styles.dictDesc}>{dict.desc}</Text>
                  </View>
                  <View style={styles.dictBody}>
                    <Text style={styles.dictPhysical}>
                      {EMOTION_COLORS[emo].emoji} {dict.physical}
                    </Text>
                    <Text style={styles.dictTip}>💡 {dict.tip}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

function generateProfileTitle(topEmotion: EmotionKey, diaries: Diary[]): string {
  const map: Record<EmotionKey, string> = {
    '기쁨': '당신은 기쁨을 잘 발견하는 사람이네요',
    '평온': '당신은 평온함을 잘 유지하는 사람이네요',
    '피로': '열심히 살아가는 당신, 쉼이 필요해요',
    '불안': '미래를 준비하는 신중한 사람이네요',
    '슬픔': '감수성이 풍부한 사람이네요',
    '분노': '정의감이 강한 사람이네요',
  };
  return `${map[topEmotion]} ${EMOTION_COLORS[topEmotion].emoji}`;
}

function generateProfileDesc(topEmotion: EmotionKey, diaries: Diary[]): string {
  if (diaries.length < EMOTION_ANALYSIS_CONFIG.MIN_DIARIES_FOR_PROFILE)
    return '기록이 쌓이면 더 정확한 감정 프로필을 만들어 드릴게요. 꾸준히 기록해 주세요!';

  const recent = diaries.slice(0, EMOTION_ANALYSIS_CONFIG.RECENT_DIARY_COUNT);
  const positiveCount = recent.filter((d) => POSITIVE.includes(d.primaryEmotion)).length;
  const ratio = positiveCount / recent.length;

  if (ratio >= 0.6)
    return '최근 한 주간 안정적인 감정 밸런스를 보여주고 있어요. 가끔 스트레스가 찾아오더라도 금방 본래의 페이스를 찾는 회복 탄력성이 뛰어납니다.';
  if (ratio >= 0.3)
    return '다양한 감정을 고르게 경험하고 있어요. 감정의 변화를 인식하는 것만으로도 큰 성장이랍니다.';
  return '최근 힘든 감정이 자주 찾아오고 있어요. 하지만 이렇게 기록하는 것 자체가 감정을 다스리는 좋은 방법이에요.';
}

function generateInsights(diaries: Diary[]): string[] {
  if (diaries.length < EMOTION_ANALYSIS_CONFIG.MIN_DIARIES_FOR_INSIGHTS) return [];

  const results: string[] = [];
  const DAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

  // Day-of-week analysis
  const dayEmotions: Record<number, EmotionKey[]> = {};
  diaries.forEach((d) => {
    const day = new Date(d.date + 'T00:00:00').getDay();
    if (!dayEmotions[day]) dayEmotions[day] = [];
    dayEmotions[day].push(d.primaryEmotion);
  });

  // Find day with most negative emotions
  let maxNegDay = -1;
  let maxNegCount = 0;
  for (const [day, emotions] of Object.entries(dayEmotions)) {
    const negCount = emotions.filter((e) => !POSITIVE.includes(e)).length;
    if (negCount > maxNegCount) {
      maxNegCount = negCount;
      maxNegDay = Number(day);
    }
  }
  if (maxNegDay >= 0 && maxNegCount >= 2)
    results.push(`${DAYS[maxNegDay]}에는 부정적 감정이 더 자주 나타나는 편이에요.`);

  // Find day with most positive emotions
  let maxPosDay = -1;
  let maxPosCount = 0;
  for (const [day, emotions] of Object.entries(dayEmotions)) {
    const posCount = emotions.filter((e) => POSITIVE.includes(e)).length;
    if (posCount > maxPosCount) {
      maxPosCount = posCount;
      maxPosDay = Number(day);
    }
  }
  if (maxPosDay >= 0 && maxPosCount >= 2)
    results.push(`${DAYS[maxPosDay]}에는 긍정적인 감정이 뚜렷하게 나타납니다.`);

  // Intensity trend
  const recent7 = diaries.slice(0, EMOTION_ANALYSIS_CONFIG.RECENT_DIARY_COUNT);
  const avgIntensity = recent7.reduce((a, d) => a + d.intensity, 0) / recent7.length;
  if (avgIntensity >= 4)
    results.push('최근 감정의 강도가 높은 편이에요. 마음 챙김이 필요할 수 있어요.');
  else if (avgIntensity <= 2)
    results.push('최근 감정 강도가 낮은 편이에요. 무기력함이 느껴진다면 작은 활동부터 시작해 보세요.');

  return results.slice(0, 3);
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
  body: {
    padding: 24,
    gap: 24,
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

  // Profile Card
  profileCard: {
    backgroundColor: COLORS.peachLight,
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  profileLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  profileTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 28,
    marginBottom: 12,
  },
  profileDesc: {
    fontSize: 14,
    color: '#6b625c',
    lineHeight: 22,
    marginBottom: 20,
  },
  topEmotionTags: {
    flexDirection: 'row',
    gap: 8,
  },
  emotionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  emotionTagIcon: {
    width: 16,
    height: 16,
  },
  emotionTagText: {
    fontSize: 12,
    fontWeight: '700',
  },

  // Reflection
  reflectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  reflectionIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reflectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 1,
    marginBottom: 8,
  },
  reflectionQuestion: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    lineHeight: 24,
  },

  // Section headers
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },

  // Insights
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  insightDotOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  insightDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.peachDark,
  },
  insightText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
    lineHeight: 22,
  },

  // Activities
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  activityIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    borderWidth: 2,
    borderColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  activityIconImg: {
    width: 26,
    height: 26,
  },
  activityTextCol: {
    flex: 1,
  },
  activityLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 2,
  },
  activityAction: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  activityArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Dictionary
  dictCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  dictHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  dictEmoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  dictEmoIcon: {
    width: 14,
    height: 14,
  },
  dictEmoText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dictDesc: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dictBody: {
    backgroundColor: COLORS.diaryBg,
    borderRadius: 14,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.white,
  },
  dictPhysical: {
    fontSize: 12,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  dictTip: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.peachDark,
    lineHeight: 18,
  },
});
