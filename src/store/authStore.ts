import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StaffProfile } from '../types';

interface AuthState {
  // 認証状態
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // ユーザー情報
  user: StaffProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  
  // アクション
  login: (user: StaffProfile, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  updateUser: (user: Partial<StaffProfile>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // 初期状態（開発中は一時的にtrue）
      isAuthenticated: true, // TODO: 本番環境ではfalseに戻す
      isLoading: false,
      user: {
        id: '1',
        staff_id: 'STAFF001',
        display_name: 'テストスタッフ',
        role: 'staff' as const,
        department: '受付',
        permissions: {},
        active: true,
        created_at: new Date().toISOString(),
      },
      accessToken: 'mock_access_token',
      refreshToken: 'mock_refresh_token',
      
      // ログイン
      login: (user, accessToken, refreshToken) => {
        set({
          isAuthenticated: true,
          user,
          accessToken,
          refreshToken,
          isLoading: false,
        });
      },
      
      // ログアウト
      logout: () => {
        set({
          isAuthenticated: false,
          user: null,
          accessToken: null,
          refreshToken: null,
          isLoading: false,
        });
      },
      
      // ローディング状態設定
      setLoading: (loading) => {
        set({ isLoading: loading });
      },
      
      // ユーザー情報更新
      updateUser: (userData) => {
        const currentUser = get().user;
        if (currentUser) {
          set({
            user: { ...currentUser, ...userData },
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    }
  )
); 