export const COLORS = {
  // Core palette
  bg: '#F2EDE7',
  appBg: '#FCFBF9',
  peach: '#E5C0A6',
  peachDark: '#C49A80',
  peachLight: '#F7EFEA',
  border: '#EADACC',
  borderLight: '#F0EAE1',
  textPrimary: '#4A403A',
  textSecondary: '#9B8F86',
  white: '#FFFFFF',
  tabInactive: '#D1C7BD',
  diaryBg: '#FAF7F2',

  // Semantic — error / danger
  error: '#D47E7A',
  errorBg: '#FCEAE8',
  dangerText: '#E57373',
  dangerBg: '#FFF5F5',
  dangerBorder: '#FECACA',

  // Semantic — premium / accent
  premium: '#D4A373',
  premiumBg: '#FFF8F0',
  premiumText: '#C49A80',

  // Semantic — sync loading
  syncBg: '#FAF7F2',
  syncText: '#8B7E74',
};

export const TYPOGRAPHY = {
  h1: { fontSize: 24, fontWeight: '700' as const },
  h2: { fontSize: 22, fontWeight: '700' as const },
  h3: { fontSize: 20, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodySmall: { fontSize: 14, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '600' as const },
  label: { fontSize: 11, fontWeight: '600' as const },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const SHADOWS = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
};

export const RADIUS = {
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
};
