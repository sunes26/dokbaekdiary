import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { RootStackParamList, Diary } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRecentDiaries, getDiaryStreak, getTodayDiary, deleteDiary } from '../services/diaryDatabase';
import { EMOTION_COLORS, EmotionKey } from '../constants/emotions';
import { getLastMondayDate } from '../services/weeklyReportService';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { toISODateString } from '../utils/date';
import DiaryCard from '../components/DiaryCard';
import GridCard from '../components/GridCard';
import { usePremium } from '../contexts/PremiumContext';
import { useUser } from '../contexts/UserContext';
import { logWarn } from '../utils/logger';

type Nav = NativeStackNavigationProp<RootStackParamList>;

function getTimeBasedGreeting(name: string): { title: string; subtitle: string } {
  const hour = new Date().getHours();
  const suffix = name ? `, ${name}님` : '';
  if (hour >= 5 && hour < 12) {
    return { title: `좋은 아침이에요${suffix}!`, subtitle: '오늘 하루도 당신의 이야기를 들려주세요.' };
  } else if (hour >= 12 && hour < 18) {
    return { title: `좋은 오후예요${suffix}!`, subtitle: '오후의 감정을 기록해 보세요.' };
  } else if (hour >= 18) {
    return { title: `좋은 저녁이에요${suffix}!`, subtitle: '편안하게 당신의 생각을 남겨보세요!' };
  } else {
    return { title: `늦은 밤이에요${suffix}`, subtitle: '오늘 하루는 어땠나요?' };
  }
}

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { isPremium } = usePremium();
  const { userName } = useUser();
  const [recentDiaries, setRecentDiaries] = useState<Diary[]>([]);
  const [streak, setStreak] = useState(0);
  const [showReportBanner, setShowReportBanner] = useState(false);
  const [showExistsModal, setShowExistsModal] = useState(false);
  const [existingDiaryId, setExistingDiaryId] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
      checkReportBanner();
    }, [])
  );

  async function loadData() {
    try {
      const [diaries, streakCount] = await Promise.all([
        getRecentDiaries(3),
        getDiaryStreak(),
      ]);
      setRecentDiaries(diaries);
      setStreak(streakCount);
    } catch (e) {
      logWarn('HomeScreen', 'loadData failed', e);
    }
  }

  async function checkReportBanner() {
    const day = new Date().getDay();
    if (day !== 1 && day !== 2) {
      setShowReportBanner(false);
      return;
    }
    const mondayStr = getLastMondayDate();
    const dismissKey = STORAGE_KEYS.REPORT_BANNER_DISMISSED(mondayStr);
    const dismissed = await AsyncStorage.getItem(dismissKey);
    setShowReportBanner(dismissed !== 'true');
  }

  async function dismissReportBanner() {
    const mondayStr = getLastMondayDate();
    const dismissKey = STORAGE_KEYS.REPORT_BANNER_DISMISSED(mondayStr);
    await AsyncStorage.setItem(dismissKey, 'true');
    setShowReportBanner(false);
  }

  async function handleRecord() {
    try {
      const today = toISODateString(new Date());
      const existing = await getTodayDiary(today);
      if (existing) {
        setExistingDiaryId(existing.id);
        setShowExistsModal(true);
      } else {
        navigation.navigate('Record');
      }
    } catch {
      navigation.navigate('Record');
    }
  }

  function handleViewExisting() {
    setShowExistsModal(false);
    const id = existingDiaryId;
    setExistingDiaryId(null);
    if (id !== null) {
      navigation.navigate('DiaryDetail', { diaryId: id });
    }
  }

  async function handleNewRecord() {
    setShowExistsModal(false);
    const idToDelete = existingDiaryId;
    setExistingDiaryId(null);
    if (idToDelete !== null) {
      try {
        await deleteDiary(idToDelete);
      } catch {
        // 삭제 실패해도 차단하지 않음
      }
    }
    navigation.navigate('Record');
  }

  const greeting = getTimeBasedGreeting(userName);

  return (
    <>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="mic" size={20} color={COLORS.textSecondary} />
          <Text style={styles.headerTitle}>독백일기</Text>
        </View>
      </View>

      {/* Hero Card */}
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>{greeting.title}</Text>
        <Text style={styles.heroSubtitle}>{greeting.subtitle}</Text>

        <TouchableOpacity
          style={styles.heroInner}
          onPress={handleRecord}
          activeOpacity={0.8}
        >
          <Ionicons name="mic" size={24} color={COLORS.white} style={{ marginBottom: 8 }} />
          <Text style={styles.heroInnerTitle}>오늘 하루 기록하기</Text>
          <Text style={styles.heroInnerSubtitle}>AI의 질문에 대답해 보세요</Text>
        </TouchableOpacity>
      </View>

      {/* Weekly Report Banner (Mon-Tue only) */}
      {showReportBanner && (
        <View style={styles.reportBanner}>
          <TouchableOpacity onPress={() => navigation.navigate('WeeklyReport', {})} activeOpacity={0.8} style={{ flex: 1 }}>
            <View style={styles.reportBannerLeft}>
              <Ionicons name="analytics" size={18} color={COLORS.peachDark} />
              <Text style={styles.reportBannerText}>지난 주 감정 리포트가 준비되었어요</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={dismissReportBanner} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={16} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Insights Grid */}
      <Text style={styles.sectionTitle}>오늘의 인사이트</Text>
      <View style={styles.grid}>
        <TouchableOpacity
          style={[styles.gridCard, { backgroundColor: COLORS.border }]}
          onPress={() => navigation.navigate('EmotionTrend')}
          activeOpacity={0.8}
        >
          {recentDiaries.length > 0 && (
            <View style={styles.miniDotsRow}>
              {recentDiaries.slice(0, 4).map((d, i) => (
                <View
                  key={i}
                  style={[
                    styles.miniDot,
                    { backgroundColor: EMOTION_COLORS[d.primaryEmotion].bg },
                  ]}
                />
              ))}
            </View>
          )}
          <Text style={[styles.gridCardTitle, { color: COLORS.white }]}>감정 흐름</Text>
          <Text style={[styles.gridCardSubtitle, { color: COLORS.white }]}>일간 음성 로그</Text>
        </TouchableOpacity>
        <GridCard
          title="그날의 목소리"
          subtitle="지난 기록 듣기"
          bg={COLORS.premium}
          hasPlay
          locked={!isPremium}
          onPress={() => navigation.navigate('AudioReflection')}
        />
        <GridCard title="오늘의 감정" bg={COLORS.peach} onPress={() => navigation.navigate('MoodAnalysis')} />
        <GridCard title="내 감정 이해하기" subtitle="보이스 코칭" bg={COLORS.borderLight} textColor={COLORS.textSecondary} locked={!isPremium} onPress={() => navigation.navigate('EmotionGuide')} />
      </View>

      {/* Streak */}
      {streak > 0 && (
        <View style={styles.streakCard}>
          <Ionicons name="flame" size={20} color={COLORS.peachDark} />
          <Text style={styles.streakText}>{streak}일 연속 기록 중!</Text>
        </View>
      )}

      {/* Recent Diaries */}
      {recentDiaries.length > 0 && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>최근 일기</Text>
            <TouchableOpacity onPress={() => navigation.navigate('DiaryList')}>
              <Text style={styles.seeAllLink}>전체 보기</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.diaryList}>
            {recentDiaries.map(diary => (
              <DiaryCard
                key={diary.id}
                diary={diary}
                onPress={() => navigation.navigate('DiaryDetail', { diaryId: diary.id })}
              />
            ))}
          </View>
        </>
      )}

      {/* Add Entry */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={handleRecord}
        activeOpacity={0.7}
      >
        <Ionicons name="add" size={18} color={COLORS.textSecondary} />
        <Text style={styles.addButtonText}>새 기록 추가</Text>
      </TouchableOpacity>
    </ScrollView>

    <Modal
      visible={showExistsModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowExistsModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalIconCircle}>
            <Text style={{ fontSize: 28 }}>🌿</Text>
          </View>
          <Text style={styles.modalTitle}>오늘 기록이 이미 있어요</Text>
          <Text style={styles.modalMessage}>
            {'오늘 하루 어떤 변화가 있었나요?\n새로 기록하면 기존 일기는 대체돼요.'}
          </Text>
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={handleViewExisting}
            >
              <Text style={styles.modalCancelText}>기존 일기 보기</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalActionBtn}
              onPress={handleNewRecord}
            >
              <Text style={styles.modalActionText}>새로 기록하기</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
    </>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  heroCard: {
    backgroundColor: COLORS.peach,
    borderRadius: 32,
    padding: 24,
    marginBottom: 32,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginBottom: 24,
  },
  heroInner: {
    backgroundColor: COLORS.peachDark,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
  },
  heroInnerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 4,
  },
  heroInnerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 16,
  },
  reportBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.peachLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reportBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  reportBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.peachDark,
    flex: 1,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  seeAllLink: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.peachDark,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  gridCard: {
    width: '47%',
    aspectRatio: 4 / 3,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'flex-end',
  },
  gridCardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  gridCardSubtitle: {
    fontSize: 10,
    opacity: 0.8,
    marginTop: 2,
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.peachLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  diaryList: {
    gap: 12,
    marginBottom: 24,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 32,
    paddingVertical: 16,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  miniDotsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 8,
  },
  miniDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalActionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: COLORS.peach,
    alignItems: 'center',
  },
  modalActionText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});
