import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, Dimensions, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import { requestNotificationPermission, scheduleDailyReminder } from '../services/notificationService';

const { width } = Dimensions.get('window');

interface OnboardingScreenProps {
  onComplete: () => void;
}

const slides = [
  {
    icon: 'mic' as const,
    title: '3분만 말해보세요',
    description: 'AI가 당신의 이야기를 따뜻한 일기로 바꿔드려요.',
  },
  {
    icon: 'calendar' as const,
    title: '감정을 한눈에',
    description: '매일의 감정이 캘린더에 색깔로 기록돼요.',
  },
  {
    icon: 'notifications' as const,
    title: '매일 저녁, 다정한 알림',
    description: '하루를 돌아볼 시간을 알려드릴게요.',
  },
];

export default function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const { showAlert } = useAlert();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [name, setName] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  function handleNext() {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    } else {
      setShowNameInput(true);
    }
  }

  async function handleComplete() {
    if (!name.trim()) {
      showAlert({ title: '이름 입력', message: '이름을 입력해주세요.' });
      return;
    }
    await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, name.trim());
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_DONE, 'true');

    const granted = await requestNotificationPermission();
    if (granted) {
      await scheduleDailyReminder(21, 0, name.trim());
    }

    onComplete();
  }

  if (showNameInput) {
    return (
      <View style={styles.container}>
        <View style={styles.nameContainer}>
          <View style={styles.nameIconCircle}>
            <Ionicons name="person" size={40} color={COLORS.peachDark} />
          </View>
          <Text style={styles.nameTitle}>이름을 알려주세요</Text>
          <Text style={styles.nameSubtitle}>일기에서 사용할 이름이에요.</Text>
          <TextInput
            style={styles.nameInput}
            value={name}
            onChangeText={setName}
            placeholder="이름"
            placeholderTextColor={COLORS.textSecondary}
            autoFocus
          />
          <TouchableOpacity style={styles.completeButton} onPress={handleComplete}>
            <Text style={styles.completeButtonText}>시작하기</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.iconCircle}>
              <Ionicons name={item.icon} size={48} color={COLORS.peachDark} />
            </View>
            <Text style={styles.slideTitle}>{item.title}</Text>
            <Text style={styles.slideDesc}>{item.description}</Text>
          </View>
        )}
        keyExtractor={(_, i) => String(i)}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentIndex && styles.dotActive]}
            />
          ))}
        </View>
        <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
          <Text style={styles.nextButtonText}>
            {currentIndex < slides.length - 1 ? '다음' : '시작하기'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.appBg,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  slideTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  slideDesc: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    padding: 24,
    paddingBottom: 48,
    alignItems: 'center',
    gap: 24,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.borderLight,
  },
  dotActive: {
    backgroundColor: COLORS.peach,
    width: 24,
  },
  nextButton: {
    backgroundColor: COLORS.peach,
    borderRadius: 16,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
  },
  nextButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 17,
  },
  nameContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  nameIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  nameTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  nameSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 32,
  },
  nameInput: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.textPrimary,
    width: '100%',
    textAlign: 'center',
    marginBottom: 24,
  },
  completeButton: {
    backgroundColor: COLORS.peach,
    borderRadius: 16,
    paddingVertical: 16,
    width: '100%',
    alignItems: 'center',
  },
  completeButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 17,
  },
});
