import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

interface AdUnlockContextValue {
  isUnlocked: (featureKey: string) => boolean;
  unlock: (featureKey: string) => void;
}

const AdUnlockContext = createContext<AdUnlockContextValue | undefined>(undefined);

export function AdUnlockProvider({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState<Record<string, boolean>>({});

  const isUnlocked = useCallback(
    (featureKey: string) => unlocked[featureKey] === true,
    [unlocked],
  );

  const unlock = useCallback((featureKey: string) => {
    setUnlocked(prev => ({ ...prev, [featureKey]: true }));
  }, []);

  const value = useMemo(
    () => ({ isUnlocked, unlock }),
    [isUnlocked, unlock],
  );

  return (
    <AdUnlockContext.Provider value={value}>
      {children}
    </AdUnlockContext.Provider>
  );
}

export function useAdUnlock(): AdUnlockContextValue {
  const ctx = useContext(AdUnlockContext);
  if (ctx === undefined) {
    throw new Error('useAdUnlock must be used within an AdUnlockProvider');
  }
  return ctx;
}
