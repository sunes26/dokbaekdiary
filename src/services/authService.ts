import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
  deleteUser,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithCredential,
  fetchSignInMethodsForEmail,
  linkWithCredential,
  EmailAuthProvider,
  User,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from './firebase';
import { createUserProfile, fetchUserProfile, deleteAllUserData } from './firestoreSync';
import { deleteAllLocalData } from './diaryDatabase';
import { deleteAllUserAudioFiles } from './audioStorageService';
import { logWarn } from '../utils/logger';
import { STORAGE_KEYS } from '../constants/storageKeys';

/**
 * 이메일 + 비밀번호 로그인
 */
export async function signInWithEmail(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email, password);

  // Firestore에서 유저 프로필 복원 (기기 변경 대응)
  try {
    const profile = await fetchUserProfile();
    if (profile) {
      await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, profile.name);
      await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_DONE, 'true');
    }
  } catch (err) {
    logWarn('Auth', 'Failed to restore user profile on login', err);
  }

  return credential.user;
}

/**
 * 이메일에 이미 연결된 로그인 방식이 있는지 확인
 */
export async function getExistingSignInMethods(email: string): Promise<string[]> {
  try {
    return await fetchSignInMethodsForEmail(auth, email);
  } catch {
    return [];
  }
}

/**
 * 이메일 + 비밀번호 회원가입
 * 가입 후 displayName 설정 + AsyncStorage에 이름 저장
 * 이미 다른 방식(Google 등)으로 가입된 이메일이면 에러 발생
 */
export async function signUpWithEmail(email: string, password: string, name: string): Promise<User> {
  // 기존 로그인 방식 확인
  const methods = await getExistingSignInMethods(email);
  if (methods.length > 0 && !methods.includes('password')) {
    const providerName = methods.includes('google.com') ? 'Google' : '다른 소셜';
    throw Object.assign(
      new Error(`이미 ${providerName} 계정으로 가입된 이메일입니다. ${providerName} 로그인을 이용해주세요.`),
      { code: 'auth/account-exists-with-different-credential' }
    );
  }

  const credential = await createUserWithEmailAndPassword(auth, email, password);

  // Firebase Auth 프로필에 이름 저장
  await updateProfile(credential.user, { displayName: name });

  // Firestore에 유저 프로필 문서 생성
  await createUserProfile({ name, email });

  // AsyncStorage에도 이름 저장 (앱 내 사용)
  await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, name);
  await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_DONE, 'true');

  return credential.user;
}

/**
 * Google OAuth 로그인
 * expo-auth-session에서 받은 id_token으로 Firebase 인증
 * 이메일/비밀번호로 가입된 계정이 있으면 자동으로 Google 연동
 */
export async function signInWithGoogle(idToken: string): Promise<User> {
  const googleCredential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, googleCredential);

  // Firestore에 프로필이 있는지 직접 확인
  const existingProfile = await fetchUserProfile();
  if (existingProfile) {
    // 기존 유저 — 프로필 복원
    await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, existingProfile.name);
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_DONE, 'true');
  } else {
    // 신규 유저 — 프로필 생성
    const name = result.user.displayName || '독백일기 유저';
    const email = result.user.email || '';
    await createUserProfile({ name, email });
    await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, name);
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_DONE, 'true');
  }

  return result.user;
}

/**
 * 계정 삭제 — Firestore, Storage, SQLite, AsyncStorage, Firebase Auth 순서대로 삭제
 */
export async function deleteAccount(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Not authenticated');

  // 1. Firestore 유저 데이터 삭제
  await deleteAllUserData();

  // 2. Firebase Storage 오디오 파일 삭제
  await deleteAllUserAudioFiles();

  // 3. SQLite 로컬 데이터 삭제
  await deleteAllLocalData();

  // 4. AsyncStorage 전체 클리어
  await AsyncStorage.clear();

  // 5. Firebase Auth 계정 삭제
  await deleteUser(currentUser);
}

/**
 * 로그아웃
 */
export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

/**
 * 현재 로그인된 사용자의 UID 반환
 */
export function getCurrentUserId(): string | null {
  return auth.currentUser?.uid || null;
}

/**
 * 현재 사용자 객체 반환
 */
export function getCurrentUser(): User | null {
  return auth.currentUser;
}

/**
 * 인증 상태 변경 리스너 등록
 */
export function onAuthChanged(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    callback(user);
  });
}
