import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AppState } from 'react-native';
import Purchases from 'react-native-purchases';
import { checkPremiumStatus, purchaseMonthly, purchaseYearly, restorePurchases, isPurchasesConfigured, PurchaseCancelledError } from '../services/purchaseService';
import { logWarn } from '../utils/logger';

interface PremiumContextValue {
  isPremium: boolean;
  isLoading: boolean;
  purchase: (plan: 'monthly' | 'yearly') => Promise<boolean>;
  restore: () => Promise<boolean>;
}

const PremiumContext = createContext<PremiumContextValue | undefined>(undefined);

export function usePremium() {
  const ctx = useContext(PremiumContext);
  if (ctx === undefined) {
    throw new Error('usePremium must be used within a PremiumProvider');
  }
  return ctx;
}

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [isPremium, setIsPremium] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStatus();

    let listener: { remove: () => void } | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    function tryRegisterListener() {
      if (!isPurchasesConfigured()) {
        retryTimer = setTimeout(tryRegisterListener, 1000);
        return;
      }
      const sub = Purchases.addCustomerInfoUpdateListener((info) => {
        setIsPremium(info.entitlements?.active?.['premium'] !== undefined);
      });
      listener = sub as unknown as { remove: () => void };
    }

    tryRegisterListener();

    return () => {
      if (retryTimer) clearTimeout(retryTimer);
      if (listener && typeof listener.remove === 'function') {
        listener.remove();
      }
    };
  }, []);

  // 포그라운드 복귀 시 프리미엄 상태 갱신
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        loadStatus();
      }
    });
    return () => sub.remove();
  }, []);

  async function loadStatus() {
    try {
      const premium = await checkPremiumStatus();
      setIsPremium(premium);
    } catch (err) {
      logWarn('Premium', 'Failed to load status', err);
    } finally {
      setIsLoading(false);
    }
  }

  const purchase = useCallback(async (plan: 'monthly' | 'yearly'): Promise<boolean> => {
    try {
      const result = plan === 'monthly' ? await purchaseMonthly() : await purchaseYearly();
      if (result) setIsPremium(true);
      return result;
    } catch (err) {
      if (err instanceof PurchaseCancelledError) throw err;
      logWarn('Premium', 'Purchase failed', err);
      return false;
    }
  }, []);

  const restore = useCallback(async (): Promise<boolean> => {
    try {
      const result = await restorePurchases();
      if (result) setIsPremium(true);
      return result;
    } catch (err) {
      logWarn('Premium', 'Restore failed', err);
      return false;
    }
  }, []);

  const value = useMemo(
    () => ({ isPremium, isLoading, purchase, restore }),
    [isPremium, isLoading, purchase, restore]
  );

  return (
    <PremiumContext.Provider value={value}>
      {children}
    </PremiumContext.Provider>
  );
}
