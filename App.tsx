import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider } from 'react-native-paper';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RootNavigator } from './src/navigation/MainNavigator';
import { LoadingScreen } from './src/components/common/LoadingScreen';
import { useAuthStore } from './src/store/authStore';
import { useThemeStore } from './src/store/themeStore';
import { AuthService } from './src/services/auth/AuthService';
import { supabase } from './src/services/supabase/client';
import { logConfiguration } from './src/constants/config';

// React Queryクライアント
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5分
    },
  },
});

export default function App() {
  const { checkAuthState, isAuthenticated, isLoading, logout, setLoading } = useAuthStore();
  const { theme, loadThemeFromStorage } = useThemeStore();

  useEffect(() => {
    // アプリ起動時に設定情報を出力
    logConfiguration();
    
    // テーマ設定を読み込み
    loadThemeFromStorage();
    
    // アプリ起動時の認証状態チェック
    checkAuthState();

    // タイムアウト保護: 10秒後に強制的にローディングを解除
    const timeoutId = setTimeout(() => {
      console.warn('認証状態チェックがタイムアウトしました。ローディングを解除します。');
      setLoading(false);
    }, 10000);

    // Supabase認証状態の変更を監視
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('認証状態変更:', event, session?.user?.id);
        
        if (event === 'INITIAL_SESSION' && session) {
          // アプリ起動時の初期セッション
          console.log('初期セッション検出 - 認証状態をチェックします');
          await checkAuthState();
        } else if (event === 'SIGNED_IN' && session) {
          // ログイン時
          await checkAuthState();
        } else if (event === 'SIGNED_OUT') {
          // ログアウト時 - 認証ストアの状態を即座にリセット
          logout();
        }
        // TOKEN_REFRESHEDイベントでのcheckAuthState呼び出しを削除
        // これにより無限ループを防止
      }
    );

    // クリーンアップ
    return () => {
      subscription.unsubscribe();
      clearTimeout(timeoutId);
    };
  }, [checkAuthState]);

  // ローディング中はローディング画面を表示
  if (isLoading) {
    return <LoadingScreen message="認証状態を確認中..." />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <PaperProvider theme={theme}>
        <NavigationContainer>
          <RootNavigator />
          <StatusBar style="auto" />
        </NavigationContainer>
      </PaperProvider>
    </QueryClientProvider>
  );
}

