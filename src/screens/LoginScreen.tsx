import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import Constants from 'expo-constants';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import {
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
} from '../services/authService';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const { showAlert } = useAlert();
  const [isLoginMode, setIsLoginMode] = useState(true);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: Constants.expoConfig?.extra?.googleWebClientId || '',
    });
  }, []);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleEmailAuth() {
    if (!email.trim() || !password.trim()) {
      showAlert({ title: '입력 오류', message: '이메일과 비밀번호를 입력해주세요.' });
      return;
    }
    if (!isLoginMode && !name.trim()) {
      showAlert({ title: '입력 오류', message: '이름을 입력해주세요.' });
      return;
    }
    if (password.length < 6) {
      showAlert({ title: '입력 오류', message: '비밀번호는 6자 이상이어야 합니다.' });
      return;
    }

    setLoading(true);
    try {
      if (isLoginMode) {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password, name.trim());
      }
      onLoginSuccess();
    } catch (err: unknown) {
      const code = err instanceof Error ? (err as Error & { code?: string }).code ?? '' : '';
      let message = '오류가 발생했습니다. 다시 시도해주세요.';
      if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
        message = '이메일 또는 비밀번호가 올바르지 않습니다.';
      } else if (code === 'auth/wrong-password') {
        message = '비밀번호가 올바르지 않습니다.';
      } else if (code === 'auth/email-already-in-use') {
        message = '이미 사용 중인 이메일입니다.';
      } else if (code === 'auth/account-exists-with-different-credential') {
        message = (err as Error).message || '이미 다른 방식으로 가입된 이메일입니다.';
      } else if (code === 'auth/invalid-email') {
        message = '유효하지 않은 이메일 형식입니다.';
      } else if (code === 'auth/weak-password') {
        message = '비밀번호가 너무 약합니다. 6자 이상 입력해주세요.';
      }
      showAlert({ title: isLoginMode ? '로그인 실패' : '회원가입 실패', message });
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;
      if (!idToken) {
        showAlert({ title: 'Google 로그인 실패', message: '인증 토큰을 받지 못했습니다.' });
        return;
      }
      await signInWithGoogle(idToken);
      onLoginSuccess();
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr?.code === statusCodes.SIGN_IN_CANCELLED) {
        // 사용자가 취소
      } else if (firebaseErr?.code === statusCodes.IN_PROGRESS) {
        // 이미 진행 중
      } else {
        showAlert({ title: 'Google 로그인 실패', message: firebaseErr?.message || '오류가 발생했습니다.' });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 로고 및 캐치프레이즈 */}
        <View style={styles.logoSection}>
          <Image source={require('../../assets/icon.png')} style={styles.logoIcon} />
          <Text style={styles.logoText}>독백일기</Text>
          <View style={styles.catchphraseBadge}>
            <Text style={styles.catchphraseText}>
              3분 말하면, AI가 당신의 하루를 기록한다
            </Text>
          </View>
        </View>

        {/* 이메일 폼 */}
        <View style={styles.formSection}>
          {!isLoginMode && (
            <TextInput
              style={styles.input}
              placeholder="이름 (닉네임)"
              placeholderTextColor={COLORS.textSecondary}
              value={name}
              onChangeText={setName}
              autoCapitalize="none"
            />
          )}
          <TextInput
            style={styles.input}
            placeholder="이메일 주소"
            placeholderTextColor={COLORS.textSecondary}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="비밀번호"
              placeholderTextColor={COLORS.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeButton}
            >
              <Ionicons
                name={showPassword ? 'eye-off' : 'eye'}
                size={20}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* 메인 버튼 */}
        <TouchableOpacity
          style={[styles.mainButton, loading && styles.mainButtonDisabled]}
          onPress={handleEmailAuth}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.mainButtonText}>
              {isLoginMode ? '이메일로 로그인' : '가입 완료하고 시작하기'}
            </Text>
          )}
        </TouchableOpacity>

        {/* 구분선 */}
        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>또는 간편 로그인</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* 소셜 로그인 */}
        <View style={styles.socialSection}>
          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleLogin}
            activeOpacity={0.8}
          >
            <Ionicons name="logo-google" size={20} color="#4285F4" />
            <Text style={styles.googleButtonText}>구글로 계속하기</Text>
          </TouchableOpacity>
        </View>

        {/* 모드 전환 */}
        <View style={styles.toggleContainer}>
          <Text style={styles.toggleText}>
            {isLoginMode ? '아직 계정이 없으신가요?' : '이미 계정이 있으신가요?'}
          </Text>
          <TouchableOpacity onPress={() => setIsLoginMode(!isLoginMode)}>
            <Text style={styles.toggleLink}>
              {isLoginMode ? '회원가입' : '로그인'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 40,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 40,
  },
  logoIcon: {
    width: 80,
    height: 80,
    borderRadius: 16,
    marginBottom: 16,
  },
  logoText: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  catchphraseBadge: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  catchphraseText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  formSection: {
    gap: 12,
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 16,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  eyeButton: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  mainButton: {
    backgroundColor: COLORS.peach,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mainButtonDisabled: {
    opacity: 0.7,
  },
  mainButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  socialSection: {
    gap: 12,
    marginBottom: 32,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 16,
    paddingVertical: 16,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  toggleText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  toggleLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
});
