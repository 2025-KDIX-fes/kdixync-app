import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StaffProfile } from '../types';
import { AuthService, LoginCredentials } from '../services/auth/AuthService';
import { supabase } from '../services/supabase/client';

interface AuthState {
  // 認証状態
  isAuthenticated: boolean;
  isLoading: boolean;
  isLoggingOut: boolean; // ログアウト処理中のフラグ
  
  // ユーザー情報
  user: StaffProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  
  // アクション
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  setLoading: (loading: boolean) => void;
  updateUser: (user: Partial<StaffProfile>) => void;
  checkAuthState: () => Promise<void>;
  refreshAuthToken: () => Promise<boolean>;
  getStaffProfile: (userId: string) => Promise<StaffProfile | null>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // 初期状態
      isAuthenticated: false,
      isLoading: true,
      isLoggingOut: false,
      user: null,
      accessToken: null,
      refreshToken: null,
      
      // ログイン
      login: async (credentials: LoginCredentials) => {
        set({ isLoading: true });
        
        try {
          const response = await AuthService.login(credentials);
          
          if (response.success && response.user && response.accessToken) {
            set({
              isAuthenticated: true,
              user: response.user,
              accessToken: response.accessToken,
              refreshToken: response.refreshToken || null,
              isLoading: false,
            });
            return { success: true };
          } else {
            set({ isLoading: false });
            return { success: false, error: response.error };
          }
        } catch (error) {
          set({ isLoading: false });
          return { 
            success: false, 
            error: error instanceof Error ? error.message : '予期しないエラーが発生しました' 
          };
        }
      },
      
      // ログアウト
      logout: async () => {
        // 既にログアウト処理中の場合は何もしない
        if (get().isLoggingOut) {
          return;
        }
        
        set({ isLoggingOut: true });
        
        try {
          // ログアウト処理中はisLoadingをtrueにしない
          // これにより、ログアウト時のホワイトアウトを防ぐ
          await AuthService.logout();
        } catch (error) {
          console.error('ログアウトエラー:', error);
        } finally {
          // ログアウト処理完了後、状態をリセット
          set({
            isAuthenticated: false,
            user: null,
            accessToken: null,
            refreshToken: null,
            isLoading: false,
            isLoggingOut: false,
          });
        }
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

      // 認証状態をチェック
      checkAuthState: async () => {
        try {
          const session = await AuthService.getCurrentSession();
          
          if (session && session.user) {
            // セッションが有効な場合、スタッフプロファイルを取得
            const staffProfile = await get().getStaffProfile(session.user.id);
            if (staffProfile) {
              set({
                isAuthenticated: true,
                user: staffProfile,
                accessToken: session.access_token,
                refreshToken: session.refresh_token,
                isLoading: false,
              });
              return;
            } else {
              // プロファイル取得失敗時もローディング状態を解除
              console.warn('スタッフプロファイルの取得に失敗しました。ログアウトします。');
              set({
                isAuthenticated: false,
                user: null,
                accessToken: null,
                refreshToken: null,
                isLoading: false,
              });
              return;
            }
          }
          
          // セッションが無効な場合
          set({
            isAuthenticated: false,
            user: null,
            accessToken: null,
            refreshToken: null,
            isLoading: false,
          });
        } catch (error) {
          console.error('認証状態チェックエラー:', error);
          set({
            isAuthenticated: false,
            user: null,
            accessToken: null,
            refreshToken: null,
            isLoading: false,
          });
        }
      },

      // スタッフプロファイルを取得（プライベートメソッド）
      getStaffProfile: async (userId: string) => {
        try {
          // 現在のセッション状態を確認
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError) {
            console.error('セッション確認エラー:', sessionError);
            return null;
          }

          if (!session || !session.access_token) {
            console.error('有効なセッションが見つかりません');
            return null;
          }

          // Supabaseクエリ（自動的に現在のセッションのJWTトークンを使用）
          const { data, error } = await supabase
            .from('staff_profiles')
            .select('*')
            .eq('user_id', userId)
            .eq('active', true)
            .single();

          if (error) {
            console.error('プロファイル取得エラー:', error);
            // RLSエラーの場合は認証問題として扱う
            if (error.code === 'PGRST116' || error.message.includes('RLS')) {
              console.error('RLS権限エラー: トークンが無効または権限不足');
            }
            return null;
          }

          return data as StaffProfile;
        } catch (error) {
          console.error('プロファイル取得エラー:', error);
          return null;
        }
      },

      // トークンをリフレッシュ
      refreshAuthToken: async () => {
        try {
          const response = await AuthService.refreshToken();
          
          if (response.success && response.accessToken) {
            set({
              accessToken: response.accessToken,
            });
            return true;
          }
          
          return false;
        } catch (error) {
          console.error('トークンリフレッシュエラー:', error);
          return false;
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
        // isLoggingOutは永続化しない（セッション間で保持する必要がない）
      }),
    }
  )
); 