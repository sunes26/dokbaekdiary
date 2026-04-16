import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { EmotionKey, EMOTION_COLORS } from '../constants/emotions';

interface EmotionTagProps {
  emotion: EmotionKey;
  size?: 'small' | 'medium';
}

export default function EmotionTag({ emotion, size = 'medium' }: EmotionTagProps) {
  const style = EMOTION_COLORS[emotion];
  if (!style) return null;

  const isSmall = size === 'small';

  return (
    <View style={[styles.container, { backgroundColor: style.bg }, isSmall && styles.small]}>
      <Image source={style.icon} style={isSmall ? styles.iconSmall : styles.icon} resizeMode="contain" />
      <Text style={[styles.text, { color: style.text }, isSmall && styles.textSmall]}>
        {emotion}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  small: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  icon: {
    width: 20,
    height: 20,
  },
  iconSmall: {
    width: 16,
    height: 16,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
  textSmall: {
    fontSize: 10,
  },
});
