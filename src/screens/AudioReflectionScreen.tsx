import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator,
} from 'react-native';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import { getQuestionsForDate } from '../constants/questions';
import { EMOTION_COLORS } from '../constants/emotions';
import { RootStackParamList, Diary } from '../types';
import { getDiariesWithAudio } from '../services/diaryDatabase';
import { preloadQuestionTTS } from '../services/ttsService';
import EmotionTag from '../components/EmotionTag';
import { formatKoreanDate } from '../utils/date';
import PremiumLock from '../components/PremiumLock';
import { usePremium } from '../contexts/PremiumContext';
import { showRewardedAdAsync } from '../services/adService';
import { useAdUnlock } from '../contexts/AdUnlockContext';
import { logWarn } from '../utils/logger';

type Nav = NativeStackNavigationProp<RootStackParamList>;

type PlaylistStep = {
  type: 'question' | 'answer';
  questionIndex: number;
  uri: string;
};

interface PlaybackStatus {
  isPlaying?: boolean;
  playing?: boolean;
  currentTime?: number;
  positionMillis?: number;
  duration?: number;
  durationMillis?: number;
  didJustFinish?: boolean;
}

export default function AudioReflectionScreen() {
  const navigation = useNavigation<Nav>();
  const { isPremium } = usePremium();
  const { isUnlocked, unlock } = useAdUnlock();
  const [adLoading, setAdLoading] = useState(false);

  async function handleWatchAd() {
    if (adLoading) return;
    setAdLoading(true);
    try {
      const earned = await showRewardedAdAsync();
      if (earned) unlock('audioReflection');
    } finally {
      setAdLoading(false);
    }
  }

  if (!isPremium && !isUnlocked('audioReflection')) {
    return <PremiumLock locked fullScreen message="그날의 목소리는 프리미엄 전용이에요" onWatchAd={handleWatchAd} adLoading={adLoading}><View /></PremiumLock>;
  }

  return <AudioReflectionContent />;
}

function AudioReflectionContent() {
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAlert();
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // TTS state
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsUris, setTtsUris] = useState<string[]>([]);

  // Selected Q&A pair
  const [selectedQIndex, setSelectedQIndex] = useState(0);

  // Playlist player state
  const [playlist, setPlaylist] = useState<PlaylistStep[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const playerRef = useRef<AudioPlayer | null>(null);
  const statusSubRef = useRef<{ remove: () => void } | null>(null);
  const currentStepRef = useRef(0);
  const playlistRef = useRef<PlaylistStep[]>([]);
  const generationIdRef = useRef(0);
  const [waveHeights, setWaveHeights] = useState<number[]>(
    Array.from({ length: 24 }, () => Math.max(6, Math.random() * 40))
  );

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setWaveHeights(Array.from({ length: 24 }, () => Math.max(6, Math.random() * 40)));
    }, 300);
    return () => clearInterval(interval);
  }, [isPlaying]);

  useFocusEffect(
    useCallback(() => {
      loadDiaries();
      return () => { releasePlayer(); };
    }, [])
  );

  async function loadDiaries() {
    try {
      const data = await getDiariesWithAudio();
      setDiaries(data);
      setSelectedIndex(0);
      resetPlayer();
    } catch (err) {
      logWarn('AudioReflection', 'Failed to load diaries', err);
    } finally {
      setLoading(false);
    }
  }

  function resetPlayer() {
    setPlaylist([]);
    setCurrentStep(0);
    currentStepRef.current = 0;
    playlistRef.current = [];
    setIsPlaying(false);
    setPosition(0);
    setDuration(0);
    setSelectedQIndex(0);
  }

  function releasePlayer() {
    if (statusSubRef.current) {
      statusSubRef.current.remove();
      statusSubRef.current = null;
    }
    if (playerRef.current) {
      try {
        playerRef.current.remove();
      } catch (err) {
        logWarn('AudioReflection', 'Failed to remove player', err);
      }
      playerRef.current = null;
    }
    setIsPlaying(false);
    setPosition(0);
    setDuration(0);
  }

  function buildPlaylist(questionUris: string[], answerUris: string[], qIndex: number): PlaylistStep[] {
    const steps: PlaylistStep[] = [];
    if (questionUris[qIndex]) {
      steps.push({ type: 'question', questionIndex: qIndex, uri: questionUris[qIndex] });
    }
    if (answerUris[qIndex]) {
      steps.push({ type: 'answer', questionIndex: qIndex, uri: answerUris[qIndex] });
    }
    return steps;
  }

  async function prepareAndPlay() {
    const diary = diaries[selectedIndex];
    if (!diary) return;

    const genId = ++generationIdRef.current;

    // diaryQuestions를 diary에서 직접 계산 (stale closure 방지)
    const questions = diary.questions?.length > 0
      ? diary.questions
      : getQuestionsForDate(diary.date || new Date().toISOString().split('T')[0]);

    // Load TTS if needed
    if (ttsUris.length === 0) {
      setTtsLoading(true);
      try {
        const uris = await preloadQuestionTTS(questions);
        if (genId !== generationIdRef.current) return;
        setTtsUris(uris);
        const pl = buildPlaylist(uris, diary.audioUris, selectedQIndex);
        setPlaylist(pl);
        playlistRef.current = pl;
        setCurrentStep(0);
        currentStepRef.current = 0;
        await playStep(0, pl);
      } catch {
        showAlert({ title: 'TTS 오류', message: 'AI 음성을 생성할 수 없습니다. 네트워크를 확인해주세요.' });
      } finally {
        setTtsLoading(false);
      }
    } else {
      const pl = buildPlaylist(ttsUris, diary.audioUris, selectedQIndex);
      setPlaylist(pl);
      playlistRef.current = pl;
      setCurrentStep(0);
      currentStepRef.current = 0;
      await playStep(0, pl);
    }
  }

  async function playStep(stepIdx: number, pl?: PlaylistStep[]) {
    const steps = pl || playlistRef.current;
    if (stepIdx >= steps.length) {
      releasePlayer();
      setCurrentStep(0);
      currentStepRef.current = 0;
      return;
    }

    releasePlayer();
    const stepItem = steps[stepIdx];

    try {
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      const player = createAudioPlayer({ uri: stepItem.uri }, { updateInterval: 200 });
      playerRef.current = player;

      statusSubRef.current = player.addListener('playbackStatusUpdate', (status: PlaybackStatus) => {
        const playing = status.isPlaying ?? status.playing;
        if (playing !== undefined) {
          const pos = status.positionMillis ?? (status.currentTime ? status.currentTime * 1000 : 0);
          const dur = status.durationMillis ?? (status.duration ? status.duration * 1000 : 0);
          setPosition(pos);
          setDuration(dur);
        }
        if (status.didJustFinish) {
          setIsPlaying(false);
          setPosition(0);
          advanceToNext(currentStepRef.current);
        }
      });

      player.play();
      setCurrentStep(stepIdx);
      currentStepRef.current = stepIdx;
      setIsPlaying(true);
    } catch {
      // Skip broken step, try next
      advanceToNext(stepIdx);
    }
  }

  function advanceToNext(fromStep: number) {
    const steps = playlistRef.current;
    const nextIdx = fromStep + 1;
    if (nextIdx >= steps.length) {
      // Pair finished — stop
      setCurrentStep(0);
      currentStepRef.current = 0;
      return;
    }
    playStep(nextIdx);
  }

  async function selectQPair(qIndex: number) {
    setSelectedQIndex(qIndex);
    if (isPlaying || playlist.length > 0) {
      releasePlayer();
      // Rebuild playlist for new pair
      if (ttsUris.length > 0) {
        const diary = diaries[selectedIndex];
        if (!diary) return;
        const pl = buildPlaylist(ttsUris, diary.audioUris, qIndex);
        setPlaylist(pl);
        playlistRef.current = pl;
        setCurrentStep(0);
        currentStepRef.current = 0;
      } else {
        resetPlayer();
        setSelectedQIndex(qIndex);
      }
    }
  }

  async function togglePlay() {
    if (playlist.length === 0) {
      await prepareAndPlay();
      return;
    }

    if (!playerRef.current) {
      await playStep(currentStep);
      return;
    }

    if (isPlaying) {
      playerRef.current.pause();
      setIsPlaying(false);
    } else {
      playerRef.current.play();
      setIsPlaying(true);
    }
  }

  async function selectDiary(index: number) {
    generationIdRef.current++;
    releasePlayer();
    setSelectedIndex(index);
    setTtsUris([]);
    resetPlayer();
  }

  const currentPlaylistStep = playlist[currentStep];
  const currentQIndex = currentPlaylistStep?.questionIndex ?? selectedQIndex;
  const currentType = currentPlaylistStep?.type ?? 'question';

  const formatTime = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
    const s = (totalSec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const formatDate = (dateStr: string) => formatKoreanDate(dateStr);

  const getRelativeLabel = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr + 'T00:00:00');
    target.setHours(0, 0, 0, 0);
    const diffDays = Math.round((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return '오늘';
    if (diffDays === 1) return '어제';
    if (diffDays < 7) return `${diffDays}일 전`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}주 전`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)}개월 전`;
    return `${Math.floor(diffDays / 365)}년 전`;
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={COLORS.peach} />
      </View>
    );
  }

  if (diaries.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>그날의 목소리</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={[styles.body, styles.centerContent]}>
          <Ionicons name="mic-off-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>아직 음성 기록이 없어요</Text>
          <Text style={styles.emptySubtext}>일기를 녹음하면 여기서 다시 들을 수 있어요</Text>
        </View>
      </View>
    );
  }

  const selectedDiary = diaries[selectedIndex];
  const audioUris = selectedDiary?.audioUris || [];
  const diaryQuestions = selectedDiary?.questions?.length > 0
    ? selectedDiary.questions
    : getQuestionsForDate(selectedDiary?.date || new Date().toISOString().split('T')[0]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>그날의 목소리</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <Text style={styles.pageTitle}>과거의 나 돌아보기</Text>
        <Text style={styles.pageSubtitle}>녹음된 목소리로 그날의 감정을 다시 느껴보세요</Text>

        {/* Audio Player Card */}
        <View style={styles.playerCard}>
          <View style={styles.playerDateBadge}>
            <Text style={styles.playerDateText}>{formatDate(selectedDiary.date)}</Text>
          </View>

          <Text style={styles.playerTitle}>
            {EMOTION_COLORS[selectedDiary.primaryEmotion]?.adjective || ''} 하루의 기록
          </Text>

          {/* Current playback label */}
          <Text style={styles.trackLabel}>
            {ttsLoading
              ? 'AI 음성 준비 중...'
              : !isPlaying && !playerRef.current
                ? '질문을 선택하고 재생하세요'
                : currentType === 'question'
                  ? `🤖 AI 질문 중... (${currentQIndex + 1}/5)`
                  : `🎤 내 답변 듣는 중... (${currentQIndex + 1}/5)`
            }
          </Text>

          {/* Question text display */}
          <Text style={styles.questionPreview}>
            Q{selectedQIndex + 1}. {diaryQuestions[selectedQIndex]}
          </Text>

          {/* Waveform visualization */}
          <View style={styles.waveformContainer}>
            {Array.from({ length: 24 }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.waveformBar,
                  {
                    height: isPlaying ? waveHeights[i] : 6,
                  },
                ]}
              />
            ))}
          </View>

          {/* Progress bar */}
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBarFill, { width: duration > 0 ? `${(position / duration) * 100}%` : '0%' }]} />
          </View>

          {/* Controls */}
          <View style={styles.controlsRow}>
            <Text style={styles.timeText}>{formatTime(position)}</Text>
            <TouchableOpacity
              style={styles.playButton}
              onPress={togglePlay}
              activeOpacity={0.8}
              disabled={ttsLoading}
            >
              {ttsLoading ? (
                <ActivityIndicator size="small" color={COLORS.premium} />
              ) : (
                <Ionicons
                  name={isPlaying ? 'pause' : 'play'}
                  size={28}
                  color={COLORS.premium}
                  style={!isPlaying ? { marginLeft: 3 } : undefined}
                />
              )}
            </TouchableOpacity>
            <Text style={styles.timeText}>-{formatTime(Math.max(0, duration - position))}</Text>
          </View>

          {/* Q&A pair selection dots */}
          <View style={styles.pairIndicators}>
            {Array.from({ length: diaryQuestions.length }).map((_, i) => {
              const hasAnswer = !!audioUris[i];
              const isActive = selectedQIndex === i;
              return (
                <TouchableOpacity
                  key={i}
                  style={styles.pairItem}
                  onPress={() => selectQPair(i)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.pairDot,
                    isActive && styles.pairDotActive,
                    !hasAnswer && styles.pairDotSkipped,
                  ]}>
                    <Text style={[
                      styles.pairDotText,
                      isActive && styles.pairDotTextActive,
                    ]}>{i + 1}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* AI Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>AI 회고 요약</Text>
          <Text style={styles.summaryText} numberOfLines={5}>
            {selectedDiary.text}
          </Text>
          <View style={styles.emotionRow}>
            {selectedDiary.emotions.map((emotion, i) => (
              <EmotionTag key={i} emotion={emotion} />
            ))}
          </View>
        </View>

        {/* Other recordings list */}
        {diaries.length > 1 && (
          <>
            <Text style={styles.listTitle}>다른 지난 기록</Text>
            <View style={styles.listContainer}>
              {diaries.map((diary, i) => {
                if (i === selectedIndex) return null;
                const emotionStyle = EMOTION_COLORS[diary.primaryEmotion];
                return (
                  <TouchableOpacity
                    key={diary.id}
                    style={styles.listItem}
                    onPress={() => selectDiary(i)}
                    activeOpacity={0.7}
                  >
                    <View>
                      <Text style={styles.listItemRelative}>{getRelativeLabel(diary.date)}</Text>
                      <Text style={styles.listItemDate}>{formatDate(diary.date)}</Text>
                    </View>
                    <View style={[styles.listItemTag, { backgroundColor: emotionStyle?.bg }]}>
                      <Text style={[styles.listItemTagText, { color: emotionStyle?.text }]}>
                        {emotionStyle?.emoji} {diary.primaryEmotion}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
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
    backgroundColor: COLORS.diaryBg,
  },
  bodyContent: {
    padding: 24,
    paddingBottom: 48,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.tabInactive,
    marginTop: 8,
  },

  // Player Card
  playerCard: {
    backgroundColor: COLORS.premium,
    borderRadius: 32,
    padding: 28,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  playerDateBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
  },
  playerDateText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  playerTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  trackLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  questionPreview: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 16,
    textAlign: 'center',
    paddingHorizontal: 8,
    lineHeight: 18,
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 48,
    marginBottom: 24,
    width: '100%',
  },
  waveformBar: {
    width: 3,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 2,
  },
  progressBarContainer: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 2,
    marginBottom: 16,
    overflow: 'hidden' as const,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  timeText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    width: 44,
    textAlign: 'center',
  },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },

  // Q&A pair indicators
  pairIndicators: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  pairItem: {
    alignItems: 'center',
  },
  pairDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pairDotActive: {
    backgroundColor: COLORS.white,
  },
  pairDotSkipped: {
    opacity: 0.4,
  },
  pairDotText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    fontWeight: '700',
  },
  pairDotTextActive: {
    color: COLORS.premium,
  },

  // Summary Card
  summaryCard: {
    backgroundColor: COLORS.peachLight,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.peachDark,
    marginBottom: 10,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 24,
    marginBottom: 12,
  },
  emotionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  // List
  listTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  listContainer: {
    gap: 10,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  listItemRelative: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  listItemDate: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  listItemTag: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  listItemTagText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
