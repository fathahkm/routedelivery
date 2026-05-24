import { MD3LightTheme, configureFonts } from 'react-native-paper';

// Clean, high-contrast, modern Slate and Orange theme
export const themeColors = {
  primary: '#F97316',      // Slate Orange
  primaryContainer: '#FFEDD5', // Light orange background for pills
  secondary: '#475569',    // Slate 600
  secondaryContainer: '#E2E8F0', // Slate 200
  background: '#F8FAFC',   // Soft Slate white
  surface: '#FFFFFF',      // Pure white card background
  surfaceVariant: '#F1F5F9', // Slate 100 for alternative rows/cards
  error: '#EF4444',        // Red
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#7C2D12', // Dark orange text for pills
  onSecondary: '#FFFFFF',
  onBackground: '#1E293B', // Slate 800 for main text
  onSurface: '#1E293B',    // Slate 800
  onSurfaceVariant: '#475569', // Slate 600 for secondary text
  outline: '#E2E8F0',      // Slate 200 for soft borders
  shadow: 'rgba(0, 0, 0, 0.04)', // Minimal subtle shadow
};

export const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: themeColors.primary,
    primaryContainer: themeColors.primaryContainer,
    secondary: themeColors.secondary,
    secondaryContainer: themeColors.secondaryContainer,
    background: themeColors.background,
    surface: themeColors.surface,
    surfaceVariant: themeColors.surfaceVariant,
    error: themeColors.error,
    onPrimary: themeColors.onPrimary,
    onPrimaryContainer: themeColors.onPrimaryContainer,
    onSecondary: themeColors.onSecondary,
    onBackground: themeColors.onBackground,
    onSurface: themeColors.onSurface,
    onSurfaceVariant: themeColors.onSurfaceVariant,
    outline: themeColors.outline,
  },
  roundness: 12, // Beautiful rounded corners
};
