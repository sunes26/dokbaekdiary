import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import * as NavigationBar from 'expo-navigation-bar';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import { User } from 'firebase/auth';
import AppNavigator from './src/navigation/AppNavigator';
import OnboardingScreen from './src/screens/OnboardingScreen';
import LoginScreen from './src/screens/LoginScreen';
import { initDatabase, getAllDiaries } from './src/services/diaryDatabase';
import { scheduleWeeklyReportReminder } from './src/services/notificationService';
import { onAuthChanged } from './src/services/authService';
import { batchSyncDiaries } from './src/services/firestoreSync';
import { restoreFromFirestore } from './src/services/restoreService';
import { retryPendingAudioUploads, cleanupOldAudioFiles } from './src/services/audioSyncManager';
import { PremiumProvider } from './src/contexts/PremiumContext';
import { UserProvider } from './src/contexts/UserContext';
import { initPurchases } from './src/services/purchaseService';
import { preloadInterstitial, preloadRewarded } from './src/services/adService';
import ErrorBoundary from './src/components/ErrorBoundary';
import { AdUnlockProvider } from './src/contexts/AdUnlockContext';
import { AlertProvider } from './src/contexts/AlertContext';
import { COLORS } from './src/constants/theme';
import { logWarn } from './src/utils/logger';
import { STORAGE_KEYS } from './src/constants/storageKeys';

// 앱 준비 완료 전까지 네이티브 스플래시 화면 유지
SplashScreen.preventAutoHideAsync();

// Android 시스템 네비게이션 바 투명 처리 (edge-to-edge)
if (Platform.OS === 'android') {
  NavigationBar.setPositionAsync('absolute');
  NavigationBar.setBackgroundColorAsync('transparent');
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage] = useState(() => {
    const messages = [
      '당신의 하루를 불러오고 있어요...',
      '지난 기록들을 꺼내오고 있어요...',
      '소중한 기록을 준비하고 있어요...',
      '당신의 감정들을 다시 만나는 중...',
      '잠시만요, 당신의 이야기를 찾고 있어요...',
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  });

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    init().then(unsub => { unsubscribe = unsub; });
    return () => unsubscribe?.();
  }, []);

  async function init() {
    try {
      await initDatabase();

      // Firebase 인증 상태 감지
      const unsubscribe = onAuthChanged(async (firebaseUser) => {
        setUser(firebaseUser);

        if (firebaseUser) {
          // RevenueCat 초기화 + 광고 프리로드
          initPurchases(firebaseUser.uid).catch((err) => {
            logWarn('App', 'Failed to init purchases', err);
          });
          preloadInterstitial();
          preloadRewarded();

          // 양방향 동기화: Firestore → SQLite 복원 → SQLite → Firestore 업로드
          setIsSyncing(true);
          try {
            // Step 1: Firestore에서 누락된 데이터 복원
            const { diariesRestored, reportsRestored } = await restoreFromFirestore();
            if (diariesRestored > 0 || reportsRestored > 0) {
              logWarn('App', `복원 완료: 일기 ${diariesRestored}개, 리포트 ${reportsRestored}개`);
            }

            // Step 2: 로컬 데이터를 Firestore에 업로드
            const localDiaries = await getAllDiaries();
            if (localDiaries.length > 0) {
              batchSyncDiaries(localDiaries).catch((err) => {
                logWarn('App', 'Batch sync failed', err);
              });
            }
          } catch (err) {
            logWarn('App', '동기화 오류', err);
          } finally {
            setIsSyncing(false);
          }

          // 백그라운드: 실패했던 오디오 업로드 재시도 → 완료 후 오래된 파일 정리 (순차 실행)
          retryPendingAudioUploads()
            .then(() => cleanupOldAudioFiles())
            .catch((err) => {
              logWarn('App', 'Audio sync/cleanup failed', err);
            });

          // 온보딩 확인 + 알림 등록 (실패해도 앱 초기화 중단 방지)
          try {
            const onboardingDone = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_DONE);
            setShowOnboarding(onboardingDone !== 'true');
          } catch (err) {
            logWarn('App', 'Failed to check onboarding status', err);
          }

          try {
            await scheduleWeeklyReportReminder();
          } catch (err) {
            logWarn('App', 'Failed to schedule weekly reminder', err);
          }
        }
      });

      return unsubscribe;
    } catch (err) {
      logWarn('App', 'Init error', err);
    } finally {
      setIsReady(true);
    }
  }

  const handleLoginSuccess = useCallback(() => {
    // onAuthChanged 리스너가 user 상태를 자동 업데이트
  }, []);

  async function handleOnboardingComplete() {
    setShowOnboarding(false);
  }

  const onLayoutRootView = useCallback(async () => {
    if (isReady) {
      await SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) return null;

  return (
    <SafeAreaProvider onLayout={onLayoutRootView}>
      <ErrorBoundary>
        <AlertProvider>
          <UserProvider>
            <PremiumProvider>
              <AdUnlockProvider>
              <StatusBar style="dark" />
              {isSyncing ? (
                // 0. 데이터 복원 중 → 로딩 화면
                <View style={syncStyles.container}>
                  <ActivityIndicator size="large" color={COLORS.premium} />
                  <Text style={syncStyles.text}>{syncMessage}</Text>
                </View>
              ) : !user ? (
                // 1. 로그인 안 됨 → 로그인 화면
                <LoginScreen onLoginSuccess={handleLoginSuccess} />
              ) : showOnboarding ? (
                // 2. 로그인 됨 + 온보딩 미완료 → 온보딩
                <OnboardingScreen onComplete={handleOnboardingComplete} />
              ) : (
                // 3. 로그인 됨 + 온보딩 완료 → 메인 앱
                <NavigationContainer>
                  <AppNavigator />
                </NavigationContainer>
              )}
              </AdUnlockProvider>
            </PremiumProvider>
          </UserProvider>
        </AlertProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const syncStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.syncBg,
  },
  text: {
    marginTop: 16,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.syncText,
  },
});
