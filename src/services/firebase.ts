import { initializeApp } from 'firebase/app';
// @ts-expect-error — getReactNativePersistence는 firebase/auth의 RN 번들에서 제공
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra ?? {};

// 필수 환경변수 검증
const REQUIRED_KEYS = ['firebaseApiKey', 'firebaseProjectId'] as const;
for (const key of REQUIRED_KEYS) {
  if (!extra[key]) {
    throw new Error(`[Firebase] 필수 설정 누락: ${key}. .env 파일을 확인하세요.`);
  }
}

const firebaseConfig = {
  apiKey: extra.firebaseApiKey,
  authDomain: extra.firebaseAuthDomain || '',
  projectId: extra.firebaseProjectId,
  storageBucket: extra.firebaseStorageBucket || '',
  messagingSenderId: extra.firebaseMessagingSenderId || '',
  appId: extra.firebaseAppId || '',
};

const app = initializeApp(firebaseConfig);

// AsyncStorage를 사용하여 인증 상태 영속화
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});
export const firestore = getFirestore(app);
export const storage = getStorage(app);
export default app;
