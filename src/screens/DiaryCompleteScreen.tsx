import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { EMOTION_COLORS } from '../constants/emotions';
import { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'DiaryComplete'>;

const QUOTES = [
  '당신의 감정은 소중해요.',
  '기록하는 하루가 쌓여 변화를 만들어요.',
  '오늘의 당신, 수고했어요.',
  '꾸준한 기록이 나를 이해하는 첫걸음이에요.',
  '감정을 마주한 당신은 용감해요.',
];

export default function DiaryCompleteScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { primaryEmotion, streak } = route.params;
  const emotionStyle = EMOTION_COLORS[primaryEmotion];
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);


  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={[styles.iconCircle, { backgroundColor: emotionStyle.bg }]}>
          <Image source={emotionStyle.icon} style={styles.icon} resizeMode="contain" />
        </View>

        <Text style={[styles.emotionName, { color: emotionStyle.text }]}>
          {primaryEmotion}
        </Text>

        <Text style={styles.title}>오늘도 기록을 마쳤어요!</Text>

        {streak > 0 && (
          <View style={styles.streakRow}>
            <Ionicons name="flame" size={18} color={COLORS.peachDark} />
            <Text style={styles.streakText}>{streak}일 연속 기록 중!</Text>
          </View>
        )}

        <Text style={styles.quote}>"{quote}"</Text>
      </View>

      <TouchableOpacity
        style={styles.homeBtn}
        onPress={() => navigation.popToTop()}
        activeOpacity={0.8}
      >
        <Text style={styles.homeBtnText}>홈으로 돌아가기</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.peachLight,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 32,
    padding: 40,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  icon: {
    width: 48,
    height: 48,
  },
  emotionName: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 20,
    textAlign: 'center',
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.peachLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    marginBottom: 20,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  quote: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 22,
  },
  homeBtn: {
    backgroundColor: COLORS.peachDark,
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 48,
    marginTop: 32,
  },
  homeBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});
