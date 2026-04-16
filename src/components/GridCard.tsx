import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

interface GridCardProps {
  title: string;
  subtitle?: string;
  bg: string;
  textColor?: string;
  hasPlay?: boolean;
  locked?: boolean;
  onPress?: () => void;
}

export default function GridCard({
  title,
  subtitle,
  bg,
  textColor = '#FFFFFF',
  hasPlay,
  locked,
  onPress,
}: GridCardProps) {
  const cardContent = (
    <View style={[styles.gridCard, { backgroundColor: bg }]}>
      {locked && (
        <View style={styles.lockIcon}>
          <Ionicons name="lock-closed" size={14} color={textColor} style={{ opacity: 0.7 }} />
        </View>
      )}
      <Text style={[styles.gridCardTitle, { color: textColor }]}>{title}</Text>
      {subtitle && <Text style={[styles.gridCardSubtitle, { color: textColor }]}>{subtitle}</Text>}
      {hasPlay && (
        <View style={styles.gridPlayIcon}>
          <Ionicons name="play" size={12} color={textColor} />
        </View>
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.touchable}>
        {cardContent}
      </TouchableOpacity>
    );
  }
  return cardContent;
}

const styles = StyleSheet.create({
  touchable: {
    width: '47%',
  },
  gridCard: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 24,
    padding: 16,
    justifyContent: 'flex-end',
  },
  gridCardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  gridCardSubtitle: {
    fontSize: 10,
    opacity: 0.8,
    marginTop: 2,
  },
  lockIcon: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  gridPlayIcon: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
