import { MD3LightTheme, configureFonts } from 'react-native-paper';

// カスタムフォント設定
const fontConfig = {
  displayLarge: {
    fontFamily: 'System',
    fontSize: 57,
    fontWeight: '400' as const,
    letterSpacing: -0.25,
    lineHeight: 64,
  },
  displayMedium: {
    fontFamily: 'System',
    fontSize: 45,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 52,
  },
  displaySmall: {
    fontFamily: 'System',
    fontSize: 36,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 44,
  },
  headlineLarge: {
    fontFamily: 'System',
    fontSize: 32,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 40,
  },
  headlineMedium: {
    fontFamily: 'System',
    fontSize: 28,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 36,
  },
  headlineSmall: {
    fontFamily: 'System',
    fontSize: 24,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 32,
  },
  titleLarge: {
    fontFamily: 'System',
    fontSize: 22,
    fontWeight: '400' as const,
    letterSpacing: 0,
    lineHeight: 28,
  },
  titleMedium: {
    fontFamily: 'System',
    fontSize: 16,
    fontWeight: '500' as const,
    letterSpacing: 0.15,
    lineHeight: 24,
  },
  titleSmall: {
    fontFamily: 'System',
    fontSize: 14,
    fontWeight: '500' as const,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  bodyLarge: {
    fontFamily: 'System',
    fontSize: 16,
    fontWeight: '400' as const,
    letterSpacing: 0.5,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: 'System',
    fontSize: 14,
    fontWeight: '400' as const,
    letterSpacing: 0.25,
    lineHeight: 20,
  },
  bodySmall: {
    fontFamily: 'System',
    fontSize: 12,
    fontWeight: '400' as const,
    letterSpacing: 0.4,
    lineHeight: 16,
  },
  labelLarge: {
    fontFamily: 'System',
    fontSize: 14,
    fontWeight: '500' as const,
    letterSpacing: 0.1,
    lineHeight: 20,
  },
  labelMedium: {
    fontFamily: 'System',
    fontSize: 12,
    fontWeight: '500' as const,
    letterSpacing: 0.5,
    lineHeight: 16,
  },
  labelSmall: {
    fontFamily: 'System',
    fontSize: 11,
    fontWeight: '500' as const,
    letterSpacing: 0.5,
    lineHeight: 16,
  },
};

// 白黒モダンテーマ
export const customTheme = {
  ...MD3LightTheme,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3LightTheme.colors,
    // プライマリカラー（黒）
    primary: '#000000',
    onPrimary: '#ffffff',
    primaryContainer: '#f0f0f0',
    onPrimaryContainer: '#000000',
    
    // セカンダリカラー（グレー）
    secondary: '#666666',
    onSecondary: '#ffffff',
    secondaryContainer: '#f5f5f5',
    onSecondaryContainer: '#333333',
    
    // テルティアリカラー（ライトグレー）
    tertiary: '#999999',
    onTertiary: '#ffffff',
    tertiaryContainer: '#fafafa',
    onTertiaryContainer: '#666666',
    
    // エラーカラー（赤）
    error: '#d32f2f',
    onError: '#ffffff',
    errorContainer: '#ffebee',
    onErrorContainer: '#c62828',
    
    // 背景色
    background: '#ffffff',
    onBackground: '#000000',
    surface: '#ffffff',
    onSurface: '#000000',
    surfaceVariant: '#fafafa',
    onSurfaceVariant: '#666666',
    
    // アウトライン
    outline: '#e0e0e0',
    outlineVariant: '#f0f0f0',
    
    // シャドウ
    shadow: '#000000',
    scrim: '#000000',
    
    // 逆色
    inverseSurface: '#000000',
    inverseOnSurface: '#ffffff',
    inversePrimary: '#ffffff',
    
    // その他
    surfaceDisabled: '#f5f5f5',
    onSurfaceDisabled: '#999999',
    elevation: {
      level0: 'transparent',
      level1: '#fafafa',
      level2: '#f5f5f5',
      level3: '#f0f0f0',
      level4: '#ebebeb',
      level5: '#e0e0e0',
    },
  },
  // カスタムプロパティ
  roundness: 12,
  animation: {
    scale: 1.0,
  },
}; 