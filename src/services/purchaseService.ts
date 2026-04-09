import Purchases, { PurchasesPackage, CustomerInfo, PURCHASES_ERROR_CODE } from 'react-native-purchases';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { logWarn } from '../utils/logger';
import { STORAGE_KEYS } from '../constants/storageKeys';

const PREMIUM_CACHE_KEY = STORAGE_KEYS.PREMIUM_STATUS;

export class PurchaseCancelledError extends Error {
  constructor() {
    super('Purchase cancelled by user');
    this.name = 'PurchaseCancelledError';
  }
}

function handlePurchaseError(err: unknown): never {
  if (
    err instanceof Object &&
    'code' in err &&
    (err as { code: number }).code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR
  ) {
    throw new PurchaseCancelledError();
  }
  throw err;
}

let isConfigured = false;

export function isPurchasesConfigured(): boolean {
  return isConfigured;
}

export async function initPurchases(userId?: string): Promise<void> {
  if (isConfigured) {
    if (userId) await Purchases.logIn(userId);
    return;
  }

  const apiKey = Constants.expoConfig?.extra?.revenuecatApiKey;
  if (!apiKey) {
    logWarn('Purchase', 'RevenueCat API key not configured');
    return;
  }

  Purchases.configure({ apiKey });
  isConfigured = true;

  if (userId) {
    await Purchases.logIn(userId);
  }
}

export async function checkPremiumStatus(): Promise<boolean> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    const isPremium = customerInfo.entitlements.active['premium'] !== undefined;
    await AsyncStorage.setItem(PREMIUM_CACHE_KEY, JSON.stringify(isPremium));
    return isPremium;
  } catch (err) {
    // 네트워크 오류 시 캐시된 값 사용 — 합법 구독자 차단 방지
    logWarn('Purchase', 'Premium status check failed, falling back to cache', err);
    try {
      const cached = await AsyncStorage.getItem(PREMIUM_CACHE_KEY);
      if (cached !== null) return JSON.parse(cached) as boolean;
    } catch {
      // 캐시 읽기도 실패하면 비프리미엄으로 처리
    }
    return false;
  }
}

export async function purchaseMonthly(): Promise<boolean> {
  const offerings = await getOfferings();
  if (!offerings?.monthly) throw new Error('Monthly package not available');
  try {
    const { customerInfo } = await Purchases.purchasePackage(offerings.monthly);
    return customerInfo.entitlements.active['premium'] !== undefined;
  } catch (err) {
    return handlePurchaseError(err);
  }
}

export async function purchaseYearly(): Promise<boolean> {
  const offerings = await getOfferings();
  if (!offerings?.yearly) throw new Error('Yearly package not available');
  try {
    const { customerInfo } = await Purchases.purchasePackage(offerings.yearly);
    return customerInfo.entitlements.active['premium'] !== undefined;
  } catch (err) {
    return handlePurchaseError(err);
  }
}

export async function restorePurchases(): Promise<boolean> {
  const customerInfo = await Purchases.restorePurchases();
  const isPremium = customerInfo.entitlements.active['premium'] !== undefined;
  await AsyncStorage.setItem(PREMIUM_CACHE_KEY, JSON.stringify(isPremium));
  return isPremium;
}

export async function getOfferings(): Promise<{ monthly: PurchasesPackage | null; yearly: PurchasesPackage | null } | null> {
  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) return null;

    return {
      monthly: current.monthly,
      yearly: current.annual, // RevenueCat SDK는 'annual', 앱 내부는 'yearly'로 통일
    };
  } catch (err) {
    logWarn('Purchase', 'Failed to get offerings', err);
    return null;
  }
}
