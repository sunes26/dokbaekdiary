import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Switch, StyleSheet, Platform, Linking, ActivityIndicator, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import { scheduleDailyReminder, scheduleEmotionAwareReminder, cancelAllNotifications, requestNotificationPermission, scheduleWeeklyReportReminder } from '../services/notificationService';
import { getRecentDiaries } from '../services/diaryDatabase';
import { signOutUser, getCurrentUser, deleteAccount } from '../services/authService';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { usePremium } from '../contexts/PremiumContext';
import { useUser } from '../contexts/UserContext';
import { logWarn } from '../utils/logger';
import { STORAGE_KEYS } from '../constants/storageKeys';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function SettingsScreen() {
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAlert();
  const { isPremium } = usePremium();
  const { userName, saveUserName } = useUser();
  const [localName, setLocalName] = useState(userName);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notificationHour, setNotificationHour] = useState(21);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0); // 0=닫힘, 1=1단계, 2=최종확인

  useEffect(() => {
    setLocalName(userName);
  }, [userName]);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const notifEnabled = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED);
      const hour = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATION_HOUR);
      if (notifEnabled !== null) setNotificationsEnabled(notifEnabled === 'true');
      if (hour) setNotificationHour(parseInt(hour, 10));
    } catch (err) {
      logWarn('Settings', 'Failed to load settings', err);
    }
  }

  async function rescheduleNotification(hour: number, name: string) {
    try {
      const recent = await getRecentDiaries(1);
      const recentEmotion = recent.length > 0 ? recent[0].primaryEmotion : undefined;
      await scheduleEmotionAwareReminder(hour, 0, name, recentEmotion);
    } catch {
      await scheduleDailyReminder(hour, 0, name);
    }
    // 주간 알림도 재등록 (ID 기반 취소이므로 안전)
    await scheduleWeeklyReportReminder();
  }

  async function handleSaveName() {
    if (localName === userName) return; // no change, skip
    await saveUserName(localName);
    if (notificationsEnabled) {
      await rescheduleNotification(notificationHour, localName);
    }
  }

  async function toggleNotifications(value: boolean) {
    setNotificationsEnabled(value);
    await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED, String(value));
    if (value) {
      const granted = await requestNotificationPermission();
      if (granted) {
        await rescheduleNotification(notificationHour, localName);
      } else {
        setNotificationsEnabled(false);
        await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED, 'false');
        showAlert({ title: '권한 필요', message: '알림 권한을 허용해주세요.' });
      }
    } else {
      await cancelAllNotifications();
    }
  }

  async function handleManageSubscription() {
    const url = Platform.OS === 'ios'
      ? 'https://apps.apple.com/account/subscriptions'
      : `https://play.google.com/store/account/subscriptions?package=com.oceancode.dokbaekdiary`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        showAlert({ title: '오류', message: '구독 관리 페이지를 열 수 없어요.' });
      }
    } catch {
      showAlert({ title: '오류', message: '구독 관리 페이지를 열 수 없어요.' });
    }
  }

  function handleDeleteAccount() {
    setDeleteStep(1);
  }

  async function confirmDeleteAccount() {
    setIsDeleting(true);
    try {
      await deleteAccount();
    } catch (err) {
      logWarn('Settings', 'Account deletion failed', err);
      setDeleteStep(0);
      showAlert({ title: '오류', message: '계정 삭제 중 오류가 발생했습니다. 다시 시도해 주세요.' });
    } finally {
      setIsDeleting(false);
    }
  }

  async function changeHour(delta: number) {
    const newHour = Math.max(0, Math.min(23, notificationHour + delta));
    setNotificationHour(newHour);
    await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATION_HOUR, String(newHour));
    if (notificationsEnabled) {
      await rescheduleNotification(newHour, localName);
    }
  }

  return (
    <>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.logo}>독백일기</Text>
      <Text style={styles.title}>계정 설정</Text>

      <View style={styles.profileRow}>
        <View style={styles.avatarCircle}>
          <Ionicons name="person" size={32} color={COLORS.peachDark} />
        </View>
        <View>
          <Text style={styles.profileName}>{userName || '사용자'}</Text>
          <Text style={styles.profileSub}>{getCurrentUser()?.email || ''}</Text>
        </View>
      </View>

      {/* Premium Card */}
      {isPremium ? (
        <View style={styles.premiumActiveGroup}>
          <View style={styles.premiumCardActive}>
            <Ionicons name="checkmark-circle" size={20} color={COLORS.peachDark} />
            <Text style={styles.premiumCardActiveText}>프리미엄 이용 중</Text>
          </View>
          <TouchableOpacity
            style={styles.manageSubButton}
            activeOpacity={0.7}
            onPress={handleManageSubscription}
          >
            <Ionicons name="card-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.manageSubText}>구독 관리 / 해지</Text>
            <Ionicons name="chevron-forward" size={14} color={COLORS.textSecondary} style={{ marginLeft: 'auto' }} />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.premiumCard}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Subscription', { source: 'settings' })}
        >
          <View style={styles.premiumCardLeft}>
            <Ionicons name="star" size={20} color={COLORS.premium} />
            <View>
              <Text style={styles.premiumCardTitle}>프리미엄 업그레이드</Text>
              <Text style={styles.premiumCardSub}>모든 기능을 제한 없이 사용해 보세요</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.premium} />
        </TouchableOpacity>
      )}

      {/* User Name */}
      <View style={styles.inputGroup}>
        <Text style={styles.label}>사용자 이름</Text>
        <TextInput
          style={styles.input}
          value={localName}
          onChangeText={setLocalName}
          onBlur={handleSaveName}
          placeholder="이름을 입력하세요"
          placeholderTextColor={COLORS.textSecondary}
        />
      </View>

      {/* Notification Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>알림 설정</Text>

        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>저녁 알림</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={toggleNotifications}
            trackColor={{ false: COLORS.borderLight, true: COLORS.peach }}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>알림 시간</Text>
          <View style={styles.hourPicker}>
            <TouchableOpacity onPress={() => changeHour(-1)} style={styles.hourBtn}>
              <Ionicons name="remove" size={16} color={COLORS.peachDark} />
            </TouchableOpacity>
            <Text style={styles.hourText}>{String(notificationHour).padStart(2, '0')}:00</Text>
            <TouchableOpacity onPress={() => changeHour(1)} style={styles.hourBtn}>
              <Ionicons name="add" size={16} color={COLORS.peachDark} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* 계정 정보 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>계정</Text>
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>이메일</Text>
          <Text style={styles.emailText}>{getCurrentUser()?.email || '-'}</Text>
        </View>
      </View>

      {/* 약관 및 정책 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>약관 및 정책</Text>
        <TouchableOpacity
          style={styles.settingRow}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('TermsOfService')}
        >
          <Text style={styles.settingLabel}>이용약관</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.settingRow}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('PrivacyPolicy')}
        >
          <Text style={styles.settingLabel}>개인정보처리방침</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* 계정 삭제 */}
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={handleDeleteAccount}
        activeOpacity={0.8}
        disabled={isDeleting}
      >
        {isDeleting ? (
          <ActivityIndicator size="small" color={COLORS.dangerText} />
        ) : (
          <>
            <Ionicons name="trash-outline" size={18} color={COLORS.dangerText} />
            <Text style={styles.deleteText}>계정 삭제</Text>
          </>
        )}
      </TouchableOpacity>

      {/* 로그아웃 */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() => {
          showAlert({ title: '로그아웃', message: '정말 로그아웃하시겠습니까?', buttons: [
            { text: '취소', style: 'cancel' },
            {
              text: '로그아웃',
              style: 'destructive',
              onPress: async () => {
                try {
                  await signOutUser();
                } catch {
                  showAlert({ title: '오류', message: '로그아웃 중 오류가 발생했습니다.' });
                }
              },
            },
          ] });
        }}
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={18} color={COLORS.dangerText} />
        <Text style={styles.logoutText}>로그아웃</Text>
      </TouchableOpacity>

    </ScrollView>

    {/* 계정 삭제 커스텀 모달 */}
    <Modal visible={deleteStep > 0} transparent animationType="fade">
      <View style={modalStyles.overlay}>
        <View style={modalStyles.card}>
          {deleteStep === 1 ? (
            <>
              <View style={modalStyles.iconCircle}>
                <Ionicons name="warning-outline" size={32} color={COLORS.dangerText} />
              </View>
              <Text style={modalStyles.title}>계정 삭제</Text>
              <Text style={modalStyles.message}>
                정말 계정을 삭제하시겠습니까?{'\n\n'}
                모든 일기, 리포트, 오디오 파일이{'\n'}
                영구적으로 삭제되며 복구할 수 없습니다.
              </Text>
              <View style={modalStyles.buttonRow}>
                <TouchableOpacity
                  style={modalStyles.cancelButton}
                  onPress={() => setDeleteStep(0)}
                  activeOpacity={0.8}
                >
                  <Text style={modalStyles.cancelText}>취소</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={modalStyles.dangerButton}
                  onPress={() => setDeleteStep(2)}
                  activeOpacity={0.8}
                >
                  <Text style={modalStyles.dangerText}>삭제하기</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View style={[modalStyles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="trash-outline" size={32} color="#DC2626" />
              </View>
              <Text style={modalStyles.title}>최종 확인</Text>
              <Text style={modalStyles.message}>
                이 작업은 되돌릴 수 없습니다.{'\n'}
                정말 영구적으로 삭제하시겠습니까?
              </Text>
              {isDeleting ? (
                <View style={modalStyles.loadingRow}>
                  <ActivityIndicator size="small" color={COLORS.dangerText} />
                  <Text style={modalStyles.loadingText}>삭제 중...</Text>
                </View>
              ) : (
                <View style={modalStyles.buttonRow}>
                  <TouchableOpacity
                    style={modalStyles.cancelButton}
                    onPress={() => setDeleteStep(0)}
                    activeOpacity={0.8}
                  >
                    <Text style={modalStyles.cancelText}>취소</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[modalStyles.dangerButton, { backgroundColor: '#DC2626' }]}
                    onPress={confirmDeleteAccount}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="trash-outline" size={16} color={COLORS.white} style={{ marginRight: 4 }} />
                    <Text style={[modalStyles.dangerText, { color: COLORS.white }]}>영구 삭제</Text>
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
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
  logo: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 32,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.peachLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  profileSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
    marginLeft: 4,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  hourPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hourBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hourText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  emailText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    marginTop: 8,
  },
  deleteText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.dangerText,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    marginTop: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.dangerText,
  },
  premiumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.premiumBg,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },
  premiumCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  premiumCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.premiumText,
  },
  premiumCardSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  premiumActiveGroup: {
    marginBottom: 24,
    gap: 8,
  },
  premiumCardActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.peachLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  manageSubButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  manageSubText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  premiumCardActiveText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.premiumText,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFF3E0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  message: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.appBg,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dangerButton: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  dangerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.dangerText,
  },
});
