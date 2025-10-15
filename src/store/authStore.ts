import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { StaffProfile } from '../types';
import { AuthService, LoginCredentials } from '../services/auth/AuthService';
import { Logger } from '../utils/logger';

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
          Logger.authError('LOGOUT', 'ログアウトエラー', error);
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
        Logger.auth('CHECK_AUTH', '認証状態をチェック中');
        
        try {
          const session = await AuthService.getCurrentSession();
          
          if (session && session.user) {
            Logger.auth('CHECK_AUTH', '有効なセッションを検出、プロファイルを取得中', { 
              userId: session.user.id,
              hasAccessToken: !!session.access_token 
            });
            
            // セッションが有効な場合、スタッフプロファイルを取得
            const staffProfile = await AuthService.getStaffProfile(session.user.id);
            if (staffProfile) {
              Logger.auth('CHECK_AUTH', '認証状態チェック成功、ユーザーを認証済みに設定', {
                profileId: staffProfile.id,
                role: staffProfile.role
              });
              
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
              Logger.authError('CHECK_AUTH', 'スタッフプロファイルの取得に失敗しました。ログアウトします。', null);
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
          Logger.auth('CHECK_AUTH', '有効なセッションが見つかりません、未認証状態に設定');
          set({
            isAuthenticated: false,
            user: null,
            accessToken: null,
            refreshToken: null,
            isLoading: false,
          });
        } catch (error) {
          Logger.authError('CHECK_AUTH', '認証状態チェック中にエラーが発生しました', error);
          set({
            isAuthenticated: false,
            user: null,
            accessToken: null,
            refreshToken: null,
            isLoading: false,
          });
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
          Logger.authError('REFRESH_TOKEN', 'トークンリフレッシュエラー', error);
          return false;
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => ({
        getItem: async (key: string): Promise<string | null> => {
          // Web環境ではlocalStorageを使用
          if (Platform.OS === 'web') {
            if (typeof localStorage !== 'undefined') {
              return localStorage.getItem(key);
            }
            return null;
          }
          return await SecureStore.getItemAsync(key);
        },
        setItem: async (key: string, value: string): Promise<void> => {
          // Web環境ではlocalStorageを使用
          if (Platform.OS === 'web') {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(key, value);
            }
            return;
          }
          await SecureStore.setItemAsync(key, value);
        },
        removeItem: async (key: string): Promise<void> => {
          // Web環境ではlocalStorageを使用
          if (Platform.OS === 'web') {
            if (typeof localStorage !== 'undefined') {
              localStorage.removeItem(key);
            }
            return;
          }
          await SecureStore.deleteItemAsync(key);
        },
      })),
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