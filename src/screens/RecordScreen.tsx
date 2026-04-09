import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  RecordingPresets,
  AudioModule,
  setAudioModeAsync,
} from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import { getRotationSetsForDate } from '../constants/questions';
import { RootStackParamList } from '../types';
import WaveformAnimation from '../components/WaveformAnimation';
import { toISODateString } from '../utils/date';
import { hasApiKey } from '../services/apiClient';
import { RECORDING_CONFIG } from '../constants/config';
import { logWarn } from '../utils/logger';
import * as Haptics from 'expo-haptics';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const MAX_DURATION = RECORDING_CONFIG.MAX_DURATION_SECONDS;

const recordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};

export default function RecordScreen() {
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAlert();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [metering, setMetering] = useState(-160);
  const [audioUris, setAudioUris] = useState<string[]>([]);
  const [answered, setAnswered] = useState(false);

  // 슬롯별 순환 질문 세트 (5슬롯 × 5질문)
  const [rotationSets] = useState(() =>
    getRotationSetsForDate(toISODateString(new Date())),
  );
  // 각 슬롯에서 현재 보고 있는 질문의 인덱스 (0~4 순환)
  const [rotationIndex, setRotationIndex] = useState<number[]>([0, 0, 0, 0, 0]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const meteringRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recorderRef = useRef<any>(null);
  const mountedRef = useRef(true);
  const stepRef = useRef(step);
  const audioUrisRef = useRef(audioUris);
  const secondsRef = useRef(0);
  const finishAnswerRef = useRef(finishAnswer);

  useEffect(() => { finishAnswerRef.current = finishAnswer; });
  useEffect(() => { stepRef.current = step; }, [step]);
  useEffect(() => { audioUrisRef.current = audioUris; }, [audioUris]);

  // 타이머/미터링 정리 함수
  const clearTimers = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (meteringRef.current) { clearInterval(meteringRef.current); meteringRef.current = null; }
  }, []);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
      clearTimers();
      const recorder = recorderRef.current;
      if (recorder) {
        try { recorder.stop(); } catch (err) { logWarn('Record', 'Cleanup stop failed', err); }
        recorderRef.current = null;
      }
    };
  }, []);

  // 현재 슬롯의 현재 질문
  const currentQuestion = rotationSets[step][rotationIndex[step]];

  // 사용자가 최종 답변한 질문 목록 (Converting 화면에 전달용)
  function getAnsweredQuestions(): string[] {
    return rotationSets.map((set, i) => set[rotationIndex[i]]);
  }

  function handleSwitchQuestion() {
    setRotationIndex(prev => {
      const updated = [...prev];
      updated[step] = (updated[step] + 1) % rotationSets[step].length;
      return updated;
    });
  }

  async function startRecording() {
    if (!hasApiKey()) {
      showAlert({
        title: 'API 키 필요',
        message: 'OpenAI API 키가 설정되지 않았어요. .env 파일을 확인해주세요.',
      });
      return;
    }

    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        showAlert({ title: '권한 필요', message: '마이크 권한이 필요합니다.' });
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      // 매 녹음마다 새 recorder 생성 (수동 관리)
      const recorder = new AudioModule.AudioRecorder(recordingOptions);
      recorderRef.current = recorder;

      await recorder.prepareToRecordAsync();
      recorder.record();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsRecording(true);
      secondsRef.current = 0;
      setSeconds(0);

      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
        if (secondsRef.current >= MAX_DURATION - 1) {
          finishAnswerRef.current();
        }
      }, 1000);

      // 녹음 중일 때만 metering 폴링
      meteringRef.current = setInterval(() => {
        if (!mountedRef.current) return;
        try {
          const status = recorder.getStatus();
          if (status.isRecording && status.metering !== undefined) {
            setMetering(status.metering);
          }
        } catch (err) {
          logWarn('Record', 'Metering read failed', err);
        }
      }, 100);
    } catch (err) {
      logWarn('Record', 'startRecording failed', err);
      showAlert({ title: '오류', message: '녹음을 시작할 수 없습니다.' });
    }
  }

  async function finishAnswer() {
    clearTimers();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRecording(false);
    setMetering(-160);

    const recorder = recorderRef.current;
    if (!recorder) return;

    try {
      await recorder.stop();
      const uri = recorder.uri;

      if (uri && mountedRef.current) {
        const currentStep = stepRef.current;
        const currentUris = audioUrisRef.current;
        const newUris = [...currentUris, uri];
        setAudioUris(newUris);

        if (currentStep < rotationSets.length - 1) {
          setStep(currentStep + 1);
          secondsRef.current = 0;
          setSeconds(0);
          setAnswered(false);
        } else {
          setAnswered(true);
        }
      }
    } catch (err) {
      if (mountedRef.current) {
        showAlert({ title: '오류', message: '녹음 저장에 실패했습니다.' });
      }
    }
    recorderRef.current = null;
  }

  function handleGoBack() {
    clearTimers();
    const recorder = recorderRef.current;
    if (recorder) {
      try { recorder.stop(); } catch (err) { logWarn('Record', 'Stop recorder failed', err); }
      recorderRef.current = null;
    }
    navigation.goBack();
  }

  function handleFinishAll() {
    navigation.replace('Converting', {
      audioUris,
      questions: getAnsweredQuestions(),
    });
  }

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const isLastAnswered = step === rotationSets.length - 1 && answered;
  const canSwitchQuestion = !isRecording && !answered;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleGoBack}
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={COLORS.textSecondary}
          />
        </TouchableOpacity>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.headerProgress}>
            질문 {step + 1} / {rotationSets.length}
          </Text>
        </View>
        <View style={styles.backButton} />
      </View>

      {/* Progress Bar */}
      <View style={styles.progressBarBg}>
        <View
          style={[
            styles.progressBarFill,
            {
              width: `${((step + (isLastAnswered ? 1 : 0)) / rotationSets.length) * 100}%`,
            },
          ]}
        />
      </View>

      <View style={[styles.body, { paddingBottom: insets.bottom + 120 }]}>
        {/* AI Question Bubble */}
        <View style={styles.questionBubble}>
          <View style={styles.questionIcon}>
            <Ionicons name="sparkles" size={20} color={COLORS.peachDark} />
          </View>
          <Text style={styles.questionText}>{currentQuestion}</Text>
        </View>

        {/* 이 질문 바꾸기 */}
        {canSwitchQuestion && (
          <TouchableOpacity
            style={styles.switchButton}
            onPress={handleSwitchQuestion}
            activeOpacity={0.6}
          >
            <Ionicons
              name="refresh"
              size={14}
              color={COLORS.textSecondary}
            />
            <Text style={styles.switchButtonText}>이 질문 바꾸기</Text>
          </TouchableOpacity>
        )}

        {/* Center Area */}
        <View style={styles.center}>
          {isRecording ? (
            <>
              <Text style={styles.timer}>{formatTime(seconds)}</Text>
              <WaveformAnimation
                isRecording={isRecording}
                metering={metering}
              />
            </>
          ) : (
            !isLastAnswered && (
              <WaveformAnimation
                isRecording={false}
                idle
              />
            )
          )}
        </View>
      </View>

      {/* Footer Button - thumb zone */}
      <View style={[styles.footer, { bottom: insets.bottom + 16 }]}>
        {isLastAnswered ? (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handleFinishAll}
            activeOpacity={0.8}
          >
            <Ionicons
              name="sparkles"
              size={18}
              color={COLORS.white}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.actionButtonText}>
              기록 완료 및 일기 생성하기
            </Text>
          </TouchableOpacity>
        ) : isRecording ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.completeButton]}
            onPress={finishAnswer}
            activeOpacity={0.8}
          >
            <Ionicons
              name="checkmark"
              size={18}
              color={COLORS.peachDark}
              style={{ marginRight: 8 }}
            />
            <Text style={[styles.actionButtonText, styles.completeButtonText]}>
              대답 완료
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.actionButton}
            onPress={startRecording}
            activeOpacity={0.8}
          >
            <Ionicons
              name="mic"
              size={18}
              color={COLORS.white}
              style={{ marginRight: 8 }}
            />
            <Text style={styles.actionButtonText}>대답하기</Text>
          </TouchableOpacity>
        )}
      </View>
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
    paddingBottom: 12,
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
  headerProgress: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: COLORS.borderLight,
    marginHorizontal: 24,
    borderRadius: 2,
    marginBottom: 24,
  },
  progressBarFill: {
    height: 4,
    backgroundColor: COLORS.peach,
    borderRadius: 2,
  },
  body: {
    flex: 1,
    paddingHorizontal: 24,
    // paddingBottom set inline via useSafeAreaInsets
  },
  questionBubble: {
    backgroundColor: COLORS.peachLight,
    borderRadius: 24,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  questionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  switchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 12,
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  switchButtonText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timer: {
    fontSize: 40,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
    marginBottom: 32,
  },
  footer: {
    position: 'absolute',
    // bottom set inline via useSafeAreaInsets
    left: 24,
    right: 24,
  },
  actionButton: {
    backgroundColor: COLORS.peach,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  actionButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 17,
  },
  completeButton: {
    backgroundColor: COLORS.peachLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  completeButtonText: {
    color: COLORS.peachDark,
  },
});
