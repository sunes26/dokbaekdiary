import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated, Easing, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { RootStackParamList } from '../types';
import { transcribeAudio } from '../services/whisperService';
import { generateDiary } from '../services/aiService';
import { usePremium } from '../contexts/PremiumContext';
import { showInterstitialAsync } from '../services/adService';
import { hasApiKey } from '../services/apiClient';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'Converting'>;

type ErrorType = 'network' | 'apiKey' | 'stt' | 'diary' | 'unknown';

const ERROR_MESSAGES: Record<ErrorType, string> = {
  network: '인터넷 연결을 확인해주세요',
  apiKey: 'API 키가 설정되지 않았어요',
  stt: '음성 인식에 실패했어요',
  diary: '일기 생성에 실패했어요',
  unknown: '변환 중 오류가 발생했어요',
};

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('network timeout')), ms)
    ),
  ]);
}

function classifyError(err: unknown, stage: 'stt' | 'diary'): ErrorType {
  const msg = err instanceof Error ? err.message : '';
  if (msg.includes('Network request failed') || msg.includes('network') || msg.includes('Failed to fetch') || msg.includes('timeout')) {
    return 'network';
  }
  return stage;
}

export default function ConvertingScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { isPremium } = usePremium();
  const spinAnim = useRef(new Animated.Value(0)).current;
  const [error, setError] = useState<ErrorType | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stage, setStage] = useState<'stt' | 'generating'>('stt');
  const isProcessingRef = useRef(false);

  useEffect(() => {
    if (!isProcessing) return;
    spinAnim.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [isProcessing]);

  useEffect(() => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;
    processAudio();
  }, []);

  async function processAudio() {
    setError(null);
    setIsProcessing(true);

    try {
      // Check API key
      if (!hasApiKey()) {
        setError('apiKey');
        setIsProcessing(false);
        return;
      }

      const { audioUris, questions } = route.params;

      // STT stage
      setStage('stt');
      let transcripts: string[];
      try {
        transcripts = await withTimeout(
          Promise.all(audioUris.map(uri => transcribeAudio(uri))),
          30000
        );
      } catch (err: unknown) {
        isProcessingRef.current = false;
        setError(classifyError(err, 'stt'));
        setIsProcessing(false);
        return;
      }

      const qaTranscript = transcripts
        .map((t, i) => `질문: ${questions[i] || `질문 ${i + 1}`}\n답변: ${t}`)
        .join('\n\n');

      // Diary generation stage
      setStage('generating');
      let result;
      try {
        result = await withTimeout(generateDiary(qaTranscript, isPremium), 30000);
      } catch (err: unknown) {
        isProcessingRef.current = false;
        setError(classifyError(err, 'diary'));
        setIsProcessing(false);
        return;
      }

      // 무료 유저: 광고를 다 본 후 일기 화면으로 이동
      if (!isPremium) {
        await showInterstitialAsync();
      }

      navigation.replace('DiaryEdit', {
        diaryText: result.diary,
        emotions: result.emotions,
        intensity: result.intensity,
        audioUris,
        questions,
      });
    } catch (err: unknown) {
      isProcessingRef.current = false;
      setError('unknown');
      setIsProcessing(false);
    }
  }

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (error) {
    return (
      <View style={styles.container}>
        <View style={styles.errorIconCircle}>
          <Ionicons
            name={error === 'network' ? 'cloud-offline-outline' : 'alert-circle-outline'}
            size={36}
            color={COLORS.error}
          />
        </View>
        <Text style={styles.errorTitle}>{ERROR_MESSAGES[error]}</Text>
        <Text style={styles.errorSubtitle}>
          {error === 'apiKey'
            ? '설정 화면에서 API 키를 입력해주세요.'
            : '잠시 후 다시 시도해주세요.'}
        </Text>
        <View style={styles.errorButtons}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.secondaryButtonText}>돌아가기</Text>
          </TouchableOpacity>
          {error !== 'apiKey' && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => {
                if (isProcessingRef.current) return;
                isProcessingRef.current = true;
                processAudio();
              }}
            >
              <Text style={styles.primaryButtonText}>다시 시도</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.spinnerContainer}>
        <View style={styles.spinnerBg} />
        <Animated.View style={[styles.spinnerFg, { transform: [{ rotate: spin }] }]} />
        <Ionicons
          name="sparkles"
          size={36}
          color={COLORS.peachDark}
          style={styles.icon}
        />
      </View>
      <Text style={styles.title}>
        {stage === 'stt' ? '목소리를 텍스트로 변환 중...' : 'AI가 일기를 쓰는 중이에요...'}
      </Text>
      <Text style={styles.subtitle}>
        {stage === 'stt' ? '녹음된 음성을 인식하고 있어요.' : '목소리에 담긴 감정을 읽고 있어요.'}
      </Text>
      <View style={styles.stageIndicator}>
        <View style={[styles.stageDot, styles.stageDotActive]} />
        <View style={[styles.stageLine, stage === 'generating' && styles.stageLineActive]} />
        <View style={[styles.stageDot, stage === 'generating' && styles.stageDotActive]} />
      </View>
      <Text style={styles.stageLabel}>
        {stage === 'stt' ? '1/2 음성 인식' : '2/2 일기 생성'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.appBg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  spinnerContainer: {
    width: 128,
    height: 128,
    marginBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerBg: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 6,
    borderColor: COLORS.peachLight,
  },
  spinnerFg: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 6,
    borderColor: COLORS.peach,
    borderTopColor: 'transparent',
  },
  icon: {
    position: 'absolute',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  stageIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 32,
  },
  stageDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.borderLight,
  },
  stageDotActive: {
    backgroundColor: COLORS.peach,
  },
  stageLine: {
    width: 40,
    height: 2,
    backgroundColor: COLORS.borderLight,
    marginHorizontal: 4,
  },
  stageLineActive: {
    backgroundColor: COLORS.peach,
  },
  stageLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 8,
    fontWeight: '600',
  },
  // Error UI
  errorIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.errorBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  errorButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: COLORS.peachLight,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  primaryButton: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: COLORS.peach,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});
