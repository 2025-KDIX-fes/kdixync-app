import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme } from '../constants/theme';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  mode: ThemeMode;
  isDark: boolean;
  theme: typeof lightTheme;
  headerBackgroundColor: string;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  loadThemeFromStorage: () => Promise<void>;
}

const THEME_STORAGE_KEY = '@theme_mode';

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: 'light',
  isDark: false,
  theme: lightTheme,
  headerBackgroundColor: '#000000',

  setThemeMode: async (mode: ThemeMode) => {
    try {
      // ストレージに保存
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
      
      // 状態を更新
      const isDark = mode === 'dark' || (mode === 'system' && false); // TODO: システムテーマの検出を実装
      const theme = isDark ? darkTheme : lightTheme;
      const headerBackgroundColor = isDark ? '#666666' : '#000000';
      
      set({ mode, isDark, theme, headerBackgroundColor });
    } catch (error) {
      console.error('テーマ設定の保存に失敗しました:', error);
    }
  },

  toggleTheme: () => {
    const { mode } = get();
    const newMode: ThemeMode = mode === 'light' ? 'dark' : 'light';
    get().setThemeMode(newMode);
  },

  loadThemeFromStorage: async () => {
    try {
      const storedMode = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      const mode: ThemeMode = (storedMode as ThemeMode) || 'light';
      
      const isDark = mode === 'dark' || (mode === 'system' && false); // TODO: システムテーマの検出を実装
      const theme = isDark ? darkTheme : lightTheme;
      const headerBackgroundColor = isDark ? '#666666' : '#000000';
      
      set({ mode, isDark, theme, headerBackgroundColor });
    } catch (error) {
      console.error('テーマ設定の読み込みに失敗しました:', error);
      // エラーの場合はデフォルトのライトテーマを使用
      set({ mode: 'light', isDark: false, theme: lightTheme, headerBackgroundColor: '#000000' });
    }
  },
}));
