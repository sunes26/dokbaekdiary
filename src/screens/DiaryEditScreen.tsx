import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import { RootStackParamList } from '../types';
import { EmotionKey } from '../constants/emotions';
import { saveDiary, updateDiary, persistAudioFiles, getDiaryStreak } from '../services/diaryDatabase';
import { scheduleEmotionAwareReminder } from '../services/notificationService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EmotionTag from '../components/EmotionTag';
import { toISODateString, formatKoreanDate } from '../utils/date';
import { logWarn } from '../utils/logger';
import { STORAGE_KEYS } from '../constants/storageKeys';
import * as Haptics from 'expo-haptics';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'DiaryEdit'>;

export default function DiaryEditScreen() {
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAlert();
  const route = useRoute<Route>();
  const [text, setText] = useState(route.params.diaryText);
  const emotions = route.params.emotions;
  const isEditMode = !!route.params.diaryId;
  const initialTextRef = useRef(route.params.diaryText);
  const isSavedRef = useRef(false);

  const isDirty = text !== initialTextRef.current;

  const dateStr = isEditMode && route.params.date ? route.params.date : toISODateString(new Date());
  const dateLabel = formatKoreanDate(dateStr);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: { preventDefault: () => void; data: { action: Readonly<{ type: string }> } }) => {
      if (!isDirty || isSavedRef.current) return;

      e.preventDefault();
      showAlert({
        title: '저장하지 않은 변경사항',
        message: '편집한 내용이 저장되지 않았어요. 정말 나가시겠어요?',
        buttons: [
          { text: '계속 편집', style: 'cancel' },
          {
            text: '나가기',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ],
      });
    });
    return unsubscribe;
  }, [navigation, isDirty]);

  async function rescheduleNotification(primaryEmotion?: EmotionKey) {
    try {
      const enabled = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED);
      if (enabled !== 'true') return;
      const hour = parseInt(await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATION_HOUR) || '21', 10);
      const name = await AsyncStorage.getItem(STORAGE_KEYS.USER_NAME) || '';
      await scheduleEmotionAwareReminder(hour, 0, name, primaryEmotion);
    } catch (err) {
      logWarn('DiaryEdit', 'Failed to reschedule notification', err);
    }
  }

  async function handleSave() {
    try {
      isSavedRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (isEditMode) {
        await updateDiary(route.params.diaryId!, text, emotions, emotions[0] || '평온');
        await rescheduleNotification(emotions[0]);
        navigation.goBack();
      } else {
        const tempUris = route.params.audioUris || [];
        const savedUris = tempUris.length > 0 ? await persistAudioFiles(tempUris) : [];
        await saveDiary({
          date: dateStr,
          text,
          emotions,
          primaryEmotion: emotions[0] || '평온',
          intensity: route.params.intensity ?? 3,
          audioUri: savedUris[0] || null,
          audioUris: savedUris,
          questions: route.params.questions || [],
          createdAt: new Date().toISOString(),
        });
        await rescheduleNotification(emotions[0]);
        const streakCount = await getDiaryStreak();
        navigation.replace('DiaryComplete', {
          primaryEmotion: emotions[0] || '평온',
          streak: streakCount,
        });
      }
    } catch (err) {
      isSavedRef.current = false;
      showAlert({ title: '저장 실패', message: '일기를 저장하는 데 실패했습니다.' });
    }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{isEditMode ? '일기 수정' : '오늘의 일기 확인'}</Text>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveText}>저장</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <Text style={styles.dateLabel}>{dateLabel}</Text>

        <View style={styles.emotionRow}>
          {emotions.map((emotion, i) => (
            <EmotionTag key={i} emotion={emotion} />
          ))}
        </View>

        <View style={styles.textCard}>
          <TextInput
            style={styles.textInput}
            value={text}
            onChangeText={setText}
            multiline
            textAlignVertical="top"
          />
        </View>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  saveButton: {
    backgroundColor: COLORS.peachLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  saveText: {
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  body: {
    flex: 1,
    backgroundColor: COLORS.diaryBg,
  },
  bodyContent: {
    padding: 24,
    paddingBottom: 40,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  emotionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  textCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  textInput: {
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 24,
    minHeight: 256,
  },
});
