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
import { Logger } from './src/utils/logger';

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
      Logger.warn('APP', '認証状態チェックがタイムアウトしました。ローディングを解除します。');
      setLoading(false);
    }, 10000);

    // Supabase認証状態の変更を監視
    const { data } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        Logger.auth('AUTH_STATE_CHANGE', '認証状態変更', { event, userId: session?.user?.id });
        
        if (event === 'INITIAL_SESSION' && session) {
          // アプリ起動時の初期セッション
          Logger.auth('INITIAL_SESSION', '初期セッション検出 - 認証状態をチェックします');
          await checkAuthState();
        } else if (event === 'SIGNED_IN' && session) {
          // ログイン時
          Logger.auth('SIGNED_IN', 'ログイン検出 - 認証状態をチェックします');
          await checkAuthState();
        } else if (event === 'SIGNED_OUT') {
          // ログアウト時 - 認証ストアの状態を即座にリセット
          Logger.auth('SIGNED_OUT', 'ログアウト検出 - 認証ストアをリセットします');
          logout();
        } else if (event === 'TOKEN_REFRESHED' && session) {
          // トークンがリフレッシュされた場合、トークンのみ更新
          // checkAuthState()を呼ぶと無限ループするため、トークンのみ更新
          Logger.auth('TOKEN_REFRESHED', 'トークンがリフレッシュされました');
          // ストアのアクセストークンとリフレッシュトークンを更新
          const currentState = useAuthStore.getState();
          if (currentState.isAuthenticated) {
            currentState.updateUser({
              ...currentState.user!,
            });
            // トークンの更新はSupabase側で自動的に行われるため、ここでは何もしない
          }
        }
      }
    );
    const subscription = data.subscription;

    // クリーンアップ
    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
      clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

