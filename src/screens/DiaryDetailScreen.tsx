import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, ActivityIndicator, Share } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import { RootStackParamList, Diary } from '../types';
import { getDiaryById, deleteDiary } from '../services/diaryDatabase';
import EmotionTag from '../components/EmotionTag';
import { EMOTION_COLORS } from '../constants/emotions';
import { formatKoreanDateFromObj } from '../utils/date';
import { logWarn } from '../utils/logger';
import * as Haptics from 'expo-haptics';

type Route = RouteProp<RootStackParamList, 'DiaryDetail'>;

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function DiaryDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAlert();
  const route = useRoute<Route>();
  const [diary, setDiary] = useState<Diary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadDiary();
    }, [route.params.diaryId])
  );

  async function loadDiary() {
    setIsLoading(true);
    setLoadError(false);
    try {
      const data = await getDiaryById(route.params.diaryId);
      setDiary(data);
      if (!data) setLoadError(true);
    } catch (err) {
      logWarn('DiaryDetail', 'Failed to load diary', err);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDelete() {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      await deleteDiary(route.params.diaryId);
      setShowDeleteModal(false);
      navigation.goBack();
    } catch {
      setShowDeleteModal(false);
      showAlert({ title: '삭제 실패', message: '일기를 삭제하는 데 실패했습니다.' });
    }
  }

  async function handleShare() {
    if (!diary) return;
    const dateLabel = formatKoreanDateFromObj(new Date(diary.date + 'T00:00:00'));
    const emotionText = diary.emotions.join(', ');
    const message = `${dateLabel}\n감정: ${emotionText}\n\n${diary.text}\n\n— 독백일기`;
    try {
      await Share.share({ message });
    } catch (err) {
      logWarn('DiaryDetail', 'Share failed', err);
    }
  }

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={COLORS.peach} />
      </View>
    );
  }

  if (loadError || !diary) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>일기 상세</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centerContent}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.errorText}>일기를 불러올 수 없어요</Text>
          <TouchableOpacity onPress={loadDiary} style={styles.retryButton}>
            <Text style={styles.retryText}>다시 시도</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const dateLabel = formatKoreanDateFromObj(new Date(diary.date + 'T00:00:00'));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>일기 상세</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleShare}>
            <Ionicons name="share-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => {
            if (!diary) return;
            navigation.navigate('DiaryEdit', {
              diaryText: diary.text,
              emotions: diary.emotions,
              audioUris: diary.audioUris || [],
              questions: diary.questions || [],
              intensity: diary.intensity,
              diaryId: diary.id,
              date: diary.date,
            });
          }}>
            <Ionicons name="create-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowDeleteModal(true)}>
            <Ionicons name="trash-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <Text style={styles.dateLabel}>{dateLabel}</Text>

        <View style={styles.emotionRow}>
          {diary.emotions.map((emotion, i) => (
            <EmotionTag key={i} emotion={emotion} />
          ))}
        </View>

        <View style={styles.intensityRow}>
          <Text style={styles.intensityLabel}>감정 강도</Text>
          <View style={styles.intensityBar}>
            {[1, 2, 3, 4, 5].map(level => (
              <View
                key={level}
                style={[
                  styles.intensityPill,
                  {
                    backgroundColor: level <= diary.intensity
                      ? EMOTION_COLORS[diary.primaryEmotion]?.text || COLORS.peach
                      : COLORS.borderLight,
                  },
                ]}
              />
            ))}
          </View>
          <Text style={styles.intensityValue}>{diary.intensity}/5</Text>
        </View>

        <View style={styles.textCard}>
          <Text style={styles.diaryText}>{diary.text}</Text>
        </View>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="trash-outline" size={28} color={COLORS.error} />
            </View>
            <Text style={styles.modalTitle}>일기를 삭제할까요?</Text>
            <Text style={styles.modalMessage}>삭제된 일기는 복구할 수 없어요.</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={styles.modalCancelText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteBtn}
                onPress={handleDelete}
              >
                <Text style={styles.modalDeleteText}>삭제</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.appBg,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 16,
  },
  retryButton: {
    marginTop: 16,
    backgroundColor: COLORS.peachLight,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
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
  headerActions: {
    flexDirection: 'row',
    gap: 16,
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
    marginBottom: 12,
  },
  intensityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 10,
  },
  intensityLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  intensityBar: {
    flexDirection: 'row',
    gap: 4,
  },
  intensityPill: {
    width: 24,
    height: 8,
    borderRadius: 4,
  },
  intensityValue: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  textCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  diaryText: {
    fontSize: 15,
    color: COLORS.textPrimary,
    lineHeight: 24,
  },
  // Delete Modal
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
    backgroundColor: COLORS.errorBg,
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
  modalDeleteBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: COLORS.error,
    alignItems: 'center',
  },
  modalDeleteText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});
