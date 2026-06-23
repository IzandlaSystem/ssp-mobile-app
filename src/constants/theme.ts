// src/constants/theme.ts

export const C = {
  background: '#0A0A0B',
  surface: '#14171F',
  surfaceRaised: '#1C202B',
  accent: '#00E5FF',
  accentMuted: 'rgba(0,229,255,0.15)',
  success: '#A3FF00',
  error: '#FF3B30',
  warning: '#FF9500',
  text: '#FFFFFF',
  textSecondary: '#8892A4',
  textMuted: '#5A6474',
} as const;

export const F = {
  headline: { fontFamily: 'Inter', fontSize: 32, fontWeight: '700' as const, lineHeight: 38 },
  title: { fontFamily: 'Inter', fontSize: 18, fontWeight: '600' as const, lineHeight: 25 },
  body: { fontFamily: 'Inter', fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  label: { fontFamily: 'Inter', fontSize: 12, fontWeight: '500' as const, letterSpacing: 0.6, textTransform: 'uppercase' as const },
  stats: { fontFamily: 'Inter', fontSize: 40, fontWeight: '800' as const, lineHeight: 40, fontVariant: ['tabular-nums'] as const },
  tabular: { fontVariant: ['tabular-nums'] as const },
} as const;

export const S = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  radius: 4,
  border: 1,
} as const;

export const STATUS_COLORS: Record<string, string> = {
  idle: C.textMuted,
  running: C.accent,
  passed: C.success,
  failed: C.error,
  skipped: C.warning,
  connected: C.success,
  disconnected: C.error,
};
