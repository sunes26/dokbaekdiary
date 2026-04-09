import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';

interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface AlertConfig {
  title: string;
  message: string;
  buttons?: AlertButton[];
  icon?: keyof typeof Ionicons.glyphMap;
}

interface AlertContextValue {
  showAlert: (config: AlertConfig) => void;
}

const AlertContext = createContext<AlertContextValue | undefined>(undefined);

export function useAlert() {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAlert must be used within AlertProvider');
  return ctx;
}

export function AlertProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<AlertConfig | null>(null);

  const showAlert = useCallback((newConfig: AlertConfig) => {
    setConfig(newConfig);
    setVisible(true);
  }, []);

  const handlePress = useCallback((onPress?: () => void) => {
    setVisible(false);
    setConfig(null);
    if (onPress) setTimeout(onPress, 200);
  }, []);

  const getIcon = (): keyof typeof Ionicons.glyphMap => {
    if (config?.icon) return config.icon;
    const title = config?.title ?? '';
    if (title.includes('완료') || title.includes('성공')) return 'checkmark-circle';
    if (title.includes('실패') || title.includes('오류') || title.includes('에러')) return 'alert-circle';
    if (title.includes('삭제') || title.includes('로그아웃')) return 'warning';
    if (title.includes('권한')) return 'shield-checkmark';
    if (title.includes('입력')) return 'information-circle';
    return 'chatbubble-ellipses';
  };

  const getIconColor = (): string => {
    const title = config?.title ?? '';
    if (title.includes('완료') || title.includes('성공') || title.includes('복원 완료')) return COLORS.peachDark;
    if (title.includes('실패') || title.includes('오류') || title.includes('에러')) return COLORS.error;
    if (title.includes('삭제') || title.includes('로그아웃')) return COLORS.dangerText;
    return COLORS.peachDark;
  };

  const buttons = config?.buttons ?? [{ text: '확인', style: 'default' as const }];

  const value = useMemo(() => ({ showAlert }), [showAlert]);

  return (
    <AlertContext.Provider value={value}>
      {children}
      <Modal
        transparent
        visible={visible}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => handlePress()}
      >
        <View style={styles.overlay}>
          <View style={styles.container}>
            {/* Icon */}
            <View style={[styles.iconCircle, { backgroundColor: `${getIconColor()}18` }]}>
              <Ionicons name={getIcon()} size={28} color={getIconColor()} />
            </View>

            {/* Title */}
            <Text style={styles.title}>{config?.title}</Text>

            {/* Message */}
            <Text style={styles.message}>{config?.message}</Text>

            {/* Buttons */}
            <View style={buttons.length > 1 ? styles.buttonRow : styles.buttonSingle}>
              {buttons.map((btn, i) => {
                const isDestructive = btn.style === 'destructive';
                const isCancel = btn.style === 'cancel';
                const isPrimary = !isDestructive && !isCancel;

                return (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.button,
                      isPrimary && styles.buttonPrimary,
                      isDestructive && styles.buttonDestructive,
                      isCancel && styles.buttonCancel,
                      buttons.length > 1 && styles.buttonHalf,
                    ]}
                    onPress={() => handlePress(btn.onPress)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.buttonText,
                        isPrimary && styles.buttonTextPrimary,
                        isDestructive && styles.buttonTextDestructive,
                        isCancel && styles.buttonTextCancel,
                      ]}
                    >
                      {btn.text}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </AlertContext.Provider>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
  },
  container: {
    width: width - 72,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 28,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    fontWeight: '400',
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  buttonSingle: {
    width: '100%',
  },
  button: {
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  buttonHalf: {
    flex: 1,
  },
  buttonPrimary: {
    backgroundColor: COLORS.peach,
  },
  buttonDestructive: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  buttonCancel: {
    backgroundColor: COLORS.peachLight,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  buttonTextPrimary: {
    color: COLORS.white,
  },
  buttonTextDestructive: {
    color: COLORS.dangerText,
  },
  buttonTextCancel: {
    color: COLORS.textSecondary,
  },
});
