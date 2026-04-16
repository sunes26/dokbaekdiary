import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';

interface WaveformAnimationProps {
  isRecording: boolean;
  metering?: number; // dB value from recording, typically -160 to 0
  barCount?: number;
  idle?: boolean; // idle 모드: 잔잔한 파형 애니메이션
}

export default function WaveformAnimation({ isRecording, metering = -160, barCount = 24, idle = false }: WaveformAnimationProps) {
  const barValues = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(0.1))
  ).current;
  const historyRef = useRef<number[]>(Array(barCount).fill(0.1));
  const idleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const idlePhaseRef = useRef(0);

  // 언마운트 시 모든 애니메이션 정리
  useEffect(() => {
    return () => {
      barValues.forEach(v => v.stopAnimation());
      if (idleTimerRef.current) {
        clearInterval(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, []);

  // Idle 모드: 부드럽고 느린 사인파 애니메이션
  useEffect(() => {
    if (idle && !isRecording) {
      // idle 시작
      idlePhaseRef.current = 0;
      idleTimerRef.current = setInterval(() => {
        idlePhaseRef.current += 0.092;
        const phase = idlePhaseRef.current;

        barValues.forEach((anim, i) => {
          // 각 바마다 위상을 다르게 하여 물결 효과
          const wave = Math.sin(phase + i * 0.35) * 0.12 + 0.18;
          const target = Math.max(0.08, Math.min(0.35, wave));
          Animated.timing(anim, {
            toValue: target,
            duration: 153,
            useNativeDriver: true,
          }).start();
        });
      }, 139);

      return () => {
        if (idleTimerRef.current) {
          clearInterval(idleTimerRef.current);
          idleTimerRef.current = null;
        }
      };
    }

    // idle이 아니고 녹음도 아닌 경우 → 기존 로직(축소)
    if (!isRecording && !idle) {
      if (idleTimerRef.current) {
        clearInterval(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      historyRef.current = Array(barCount).fill(0.1);
      barValues.forEach(anim => {
        Animated.timing(anim, {
          toValue: 0.1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
      return;
    }

    // 녹음 중이면 idle 타이머 정리
    if (isRecording && idleTimerRef.current) {
      clearInterval(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, [idle, isRecording]);

  // 녹음 중 metering 반영
  useEffect(() => {
    if (!isRecording) return;

    // Normalize metering from dB (-160..0) to 0..1 range
    const clamped = Math.max(-60, Math.min(0, metering));
    const normalized = (clamped + 60) / 60; // 0..1

    // Shift history to the right, add new value at the center
    const history = historyRef.current;
    const center = Math.floor(barCount / 2);

    // Shift left half further left
    for (let i = 0; i < center; i++) {
      history[i] = history[i + 1] || 0.1;
    }
    // Shift right half further right
    for (let i = barCount - 1; i > center; i--) {
      history[i] = history[i - 1] || 0.1;
    }
    // Set center to current level with some variation
    history[center] = Math.max(0.1, normalized + (Math.random() - 0.5) * 0.15);

    // Animate each bar to its target
    barValues.forEach((anim, i) => {
      const target = Math.max(0.1, Math.min(1, history[i]));
      Animated.timing(anim, {
        toValue: target,
        duration: 85,
        useNativeDriver: true,
      }).start();
    });
  }, [isRecording, metering]);

  return (
    <View style={styles.container}>
      {barValues.map((anim, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            idle && !isRecording && styles.barIdle,
            {
              transform: [{ scaleY: anim }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 96,
    gap: 4,
  },
  bar: {
    width: 6,
    height: '100%',
    backgroundColor: COLORS.peach,
    borderRadius: 3,
  },
  barIdle: {
    opacity: 0.45,
  },
});
