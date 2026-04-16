import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface Props {
  children: React.ReactNode;
  locked: boolean;
  message?: string;
  fullScreen?: boolean;
  onWatchAd?: () => void;
  adLoading?: boolean;
}

export default function PremiumLock({ children, locked, message, fullScreen, onWatchAd, adLoading = false }: Props) {
  const navigation = useNavigation<Nav>();

  if (!locked) return <>{children}</>;

  const lockMessage = message || '프리미엄 전용 기능이에요';

  if (fullScreen) {
    return (
      <View style={styles.fullContainer}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <View style={styles.fullCenter}>
          <View style={styles.lockIconCircle}>
            <Ionicons name="lock-closed" size={32} color={COLORS.peachDark} />
          </View>
          <Text style={styles.fullTitle}>{lockMessage}</Text>
          <Text style={styles.fullSubtitle}>
            {onWatchAd
              ? '광고를 보고 한 번 이용하거나\n프리미엄으로 업그레이드하세요'
              : '프리미엄으로 업그레이드하면\n모든 기능을 이용할 수 있어요'}
          </Text>
          {onWatchAd && (
            <TouchableOpacity
              style={styles.adButton}
              onPress={onWatchAd}
              activeOpacity={0.8}
              disabled={adLoading}
            >
              {adLoading ? (
                <ActivityIndicator size="small" color={COLORS.white} style={{ marginRight: 6 }} />
              ) : (
                <Ionicons name="flash" size={16} color={COLORS.white} style={{ marginRight: 6 }} />
              )}
              <Text style={styles.adButtonText}>
                {adLoading ? '광고 로딩 중...' : '광고 보고 1회 이용하기'}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.upgradeButton, onWatchAd && styles.upgradeButtonOutlined]}
            onPress={() => navigation.navigate('Subscription', { source: 'premiumLock' })}
            activeOpacity={0.8}
          >
            <Ionicons
              name="star"
              size={16}
              color={onWatchAd ? COLORS.peach : COLORS.white}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.upgradeButtonText, onWatchAd && styles.upgradeButtonTextOutlined]}>
              프리미엄 시작하기
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Section overlay
  return (
    <View style={styles.sectionContainer}>
      {children}
      <View style={styles.overlay}>
        <Ionicons name="lock-closed" size={24} color={COLORS.peachDark} />
        <Text style={styles.overlayText}>{lockMessage}</Text>
        {onWatchAd && (
          <TouchableOpacity
            style={styles.overlayAdButton}
            onPress={onWatchAd}
            activeOpacity={0.8}
            disabled={adLoading}
          >
            {adLoading ? (
              <ActivityIndicator size="small" color={COLORS.white} style={{ marginRight: 4 }} />
            ) : (
              <Ionicons name="flash" size={14} color={COLORS.white} style={{ marginRight: 4 }} />
            )}
            <Text style={styles.overlayAdButtonText}>
              {adLoading ? '로딩 중...' : '광고 보고 해제'}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.overlayButton}
          onPress={() => navigation.navigate('Subscription', { source: 'premiumLock' })}
          activeOpacity={0.8}
        >
          <Text style={styles.overlayButtonText}>업그레이드</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Full screen
  fullContainer: {
    flex: 1,
    backgroundColor: COLORS.appBg,
    padding: 24,
    paddingTop: 48,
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
  fullCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  lockIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.peachLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  fullTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  fullSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  adButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.peach,
    borderRadius: 24,
    paddingHorizontal: 32,
    paddingVertical: 14,
    marginTop: 8,
  },
  adButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.peach,
    borderRadius: 24,
    paddingHorizontal: 32,
    paddingVertical: 14,
    marginTop: 8,
  },
  upgradeButtonOutlined: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.peach,
  },
  upgradeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  upgradeButtonTextOutlined: {
    color: COLORS.peach,
  },
  // Section overlay
  sectionContainer: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 28,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(252,251,249,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 28,
  },
  overlayText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  overlayAdButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.peach,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  overlayAdButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  overlayButton: {
    backgroundColor: 'transparent',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.peach,
  },
  overlayButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.peach,
  },
});
