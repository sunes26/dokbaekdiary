import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/storageKeys';

interface UserContextValue {
  userName: string;
  setUserName: (name: string) => void;
  saveUserName: (name: string) => Promise<void>;
  isLoaded: boolean;
}

const UserContext = createContext<UserContextValue | undefined>(undefined);

export function useUser() {
  const ctx = useContext(UserContext);
  if (ctx === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return ctx;
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [userName, setUserName] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    loadUserName();
  }, []);

  async function loadUserName() {
    try {
      const name = await AsyncStorage.getItem(STORAGE_KEYS.USER_NAME);
      if (name) setUserName(name);
    } catch {
      // AsyncStorage read failure is non-critical
    } finally {
      setIsLoaded(true);
    }
  }

  const saveUserName = useCallback(async (name: string) => {
    setUserName(name);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_NAME, name);
  }, []);

  const value = useMemo(
    () => ({ userName, setUserName, saveUserName, isLoaded }),
    [userName, setUserName, saveUserName, isLoaded]
  );

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}
