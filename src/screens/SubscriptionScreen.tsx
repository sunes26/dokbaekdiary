import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { useAlert } from '../contexts/AlertContext';
import { usePremium } from '../contexts/PremiumContext';
import { getOfferings, PurchaseCancelledError } from '../services/purchaseService';
import { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Plan = 'monthly' | 'yearly';

const BENEFITS = [
  '광고 완전 제거',
  '주간 AI 리포트 무제한 열람',
  '그날의 목소리 무제한 재생',
  '오늘의 감정 심화 분석',
  '감정 가이드',
  '과거의 나 보기 (예정)',
  'PDF 무제한 내보내기 (예정)',
];

export default function SubscriptionScreen() {
  const navigation = useNavigation<Nav>();
  const { showAlert } = useAlert();
  const { isPremium, purchase, restore } = usePremium();
  const [selectedPlan, setSelectedPlan] = useState<Plan>('yearly');
  const [loading, setLoading] = useState(false);
  const [monthlyPriceStr, setMonthlyPriceStr] = useState<string | null>(null);
  const [yearlyPriceStr, setYearlyPriceStr] = useState<string | null>(null);
  const [yearlyPerMonthStr, setYearlyPerMonthStr] = useState<string | null>(null);

  useEffect(() => {
    getOfferings().then((offerings) => {
      if (offerings?.monthly?.product) {
        setMonthlyPriceStr(offerings.monthly.product.priceString);
      }
      if (offerings?.yearly?.product) {
        setYearlyPriceStr(offerings.yearly.product.priceString);
        const perMonth = Math.round(offerings.yearly.product.price / 12);
        const currencyCode = offerings.yearly.product.currencyCode;
        if (currencyCode === 'KRW') {
          setYearlyPerMonthStr(`${perMonth.toLocaleString('ko-KR')}원`);
        } else {
          setYearlyPerMonthStr(`${offerings.yearly.product.priceString}/yr`);
        }
      }
    }).catch(() => {});
  }, []);

  async function handlePurchase() {
    setLoading(true);
    try {
      const success = await purchase(selectedPlan);
      if (success) {
        showAlert({ title: '구독 완료', message: '프리미엄이 활성화되었어요!', buttons: [
          { text: '확인', onPress: () => navigation.goBack() },
        ] });
      }
    } catch (err) {
      if (err instanceof PurchaseCancelledError) return;
      showAlert({ title: '오류', message: '구매 중 문제가 발생했어요. 다시 시도해주세요.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleRestore() {
    setLoading(true);
    try {
      const success = await restore();
      if (success) {
        showAlert({ title: '복원 완료', message: '프리미엄이 복원되었어요!', buttons: [
          { text: '확인', onPress: () => navigation.goBack() },
        ] });
      } else {
        showAlert({ title: '복원 실패', message: '복원할 구매 내역이 없어요.' });
      }
    } catch {
      showAlert({ title: '오류', message: '복원 중 문제가 발생했어요.' });
    } finally {
      setLoading(false);
    }
  }

  if (isPremium) {
    return (
      <View style={styles.container}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <View style={styles.premiumActive}>
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={32} color={COLORS.white} />
          </View>
          <Text style={styles.premiumActiveTitle}>프리미엄 이용 중</Text>
          <Text style={styles.premiumActiveSub}>모든 기능을 자유롭게 이용하세요</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
      </TouchableOpacity>

      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.starCircle}>
          <Ionicons name="star" size={32} color={COLORS.white} />
        </View>
        <Text style={styles.heroTitle}>독백일기 프리미엄</Text>
        <Text style={styles.heroSubtitle}>당신의 감정을 더 깊이 이해해 보세요</Text>
      </View>

      {/* Benefits */}
      <View style={styles.benefitsCard}>
        {BENEFITS.map((benefit, i) => (
          <View key={i} style={styles.benefitRow}>
            <Ionicons name="checkmark-circle" size={20} color={COLORS.peachDark} />
            <Text style={styles.benefitText}>{benefit}</Text>
          </View>
        ))}
      </View>

      {/* Plan Selection */}
      <Text style={styles.planSectionTitle}>플랜 선택</Text>
      <View style={styles.planRow}>
        <TouchableOpacity
          style={[styles.planCard, selectedPlan === 'monthly' && styles.planCardSelected]}
          onPress={() => setSelectedPlan('monthly')}
          activeOpacity={0.8}
        >
          <Text style={styles.planLabel}>월간</Text>
          <Text style={styles.planPrice}>{monthlyPriceStr || '8,900원'}</Text>
          <Text style={styles.planUnit}>/월</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.planCard, selectedPlan === 'yearly' && styles.planCardSelected]}
          onPress={() => setSelectedPlan('yearly')}
          activeOpacity={0.8}
        >
          <View style={styles.bestBadge}>
            <Text style={styles.bestBadgeText}>BEST</Text>
          </View>
          <Text style={styles.planLabel}>연간</Text>
          <Text style={styles.planPrice}>{yearlyPerMonthStr || '8,250원'}</Text>
          <Text style={styles.planUnit}>/월 ({yearlyPriceStr || '99,000원'}/년)</Text>
        </TouchableOpacity>
      </View>

      {/* Purchase Button */}
      <TouchableOpacity
        style={styles.purchaseButton}
        onPress={handlePurchase}
        activeOpacity={0.8}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator size="small" color={COLORS.white} />
        ) : (
          <>
            <Ionicons name="star" size={18} color={COLORS.white} style={{ marginRight: 8 }} />
            <Text style={styles.purchaseButtonText}>프리미엄 시작하기</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Footer Links */}
      <View style={styles.footerLinks}>
        <TouchableOpacity onPress={handleRestore} disabled={loading}>
          <Text style={styles.footerLinkText}>구매 복원</Text>
        </TouchableOpacity>
        <Text style={styles.footerDot}>·</Text>
        <TouchableOpacity onPress={() => navigation.navigate('TermsOfService')}>
          <Text style={styles.footerLinkText}>이용약관</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
    paddingBottom: 48,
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
  // Premium active state
  premiumActive: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
    paddingTop: 48,
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.peach,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  premiumActiveTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  premiumActiveSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  // Hero
  hero: {
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 32,
  },
  starCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.peach,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  // Benefits
  benefitsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 32,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  benefitText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  // Plans
  planSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  planRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  planCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.borderLight,
  },
  planCardSelected: {
    borderColor: COLORS.peach,
    backgroundColor: COLORS.peachLight,
  },
  bestBadge: {
    backgroundColor: COLORS.peachDark,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 8,
  },
  bestBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.white,
  },
  planLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  planUnit: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  // Purchase
  purchaseButton: {
    backgroundColor: COLORS.peach,
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 20,
  },
  purchaseButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
  },
  // Footer
  footerLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  footerLinkText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  footerDot: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});
