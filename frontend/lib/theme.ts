// Theme colors - Pink dominant, Light mode
export const COLORS = {
  // Primary colors - Pink theme
  primary: '#f22a81',
  primaryDark: '#fa0c6a',
  primaryLight: '#ff4699',
  primaryAccent: '#f42a7f',
  primarySoft: '#ffafcc',
  
  // Background colors
  background: '#FFFFFF',
  backgroundSecondary: '#FFF5F8',
  card: '#FFFFFF',
  
  // Text colors
  text: '#1A1A2E',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  
  // Border colors
  border: '#F9D5E5',
  borderLight: '#FFF0F5',
  
  // Status colors
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
  
  // Other
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0, 0, 0, 0.5)',
};

// Font family - Use web-safe fallback that CSS will override with Poppins
import { Platform } from 'react-native';

const fontFamily = Platform.select({
  web: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  ios: 'System',
  android: 'Roboto',
  default: 'System',
});

export const FONTS = {
  regular: fontFamily,
  medium: fontFamily,
  semiBold: fontFamily,
  bold: fontFamily,
};

// Typography presets with font family
export const TYPOGRAPHY = {
  h1: {
    fontFamily: fontFamily,
    fontSize: 32,
    fontWeight: '700' as const,
    color: COLORS.text,
  },
  h2: {
    fontFamily: fontFamily,
    fontSize: 24,
    fontWeight: '600' as const,
    color: COLORS.text,
  },
  h3: {
    fontFamily: fontFamily,
    fontSize: 20,
    fontWeight: '600' as const,
    color: COLORS.text,
  },
  body: {
    fontFamily: fontFamily,
    fontSize: 16,
    fontWeight: '400' as const,
    color: COLORS.text,
  },
  bodySmall: {
    fontFamily: fontFamily,
    fontSize: 14,
    fontWeight: '400' as const,
    color: COLORS.textSecondary,
  },
  button: {
    fontFamily: fontFamily,
    fontSize: 16,
    fontWeight: '600' as const,
  },
  caption: {
    fontFamily: fontFamily,
    fontSize: 12,
    fontWeight: '400' as const,
    color: COLORS.textSecondary,
  },
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
};
