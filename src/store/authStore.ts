import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StaffProfile } from '../types';
import { AuthService, LoginCredentials } from '../services/auth/AuthService';
import { supabase } from '../services/supabase/client';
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
        Logger.auth('CHECK_AUTH', '認証状態をチェック中');
        
        try {
          const session = await AuthService.getCurrentSession();
          
          if (session && session.user) {
            Logger.auth('CHECK_AUTH', '有効なセッションを検出、プロファイルを取得中', { 
              userId: session.user.id,
              hasAccessToken: !!session.access_token 
            });
            
            // セッションが有効な場合、スタッフプロファイルを取得
            const staffProfile = await get().getStaffProfile(session.user.id);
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

      // スタッフプロファイルを取得（プライベートメソッド）
      getStaffProfile: async (userId: string) => {
        Logger.supabase('GET_PROFILE_STORE', 'ストアからスタッフプロファイルを取得中', { userId });
        
        try {
          // 現在のセッション状態を確認
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          
          if (sessionError) {
            Logger.supabaseError('GET_PROFILE_STORE', 'セッション確認エラー', sessionError);
            return null;
          }

          if (!session || !session.access_token) {
            Logger.supabaseError('GET_PROFILE_STORE', '有効なセッションが見つかりません', null);
            return null;
          }

          Logger.supabase('GET_PROFILE_STORE', 'セッション確認成功、プロファイルクエリを実行中', {
            userId,
            hasAccessToken: !!session.access_token
          });

          // Supabaseクエリ（自動的に現在のセッションのJWTトークンを使用）
          const { data, error } = await supabase
            .from('staff_profiles')
            .select('*')
            .eq('user_id', userId)
            .eq('active', true)
            .single();

          if (error) {
            Logger.supabaseError('GET_PROFILE_STORE', 'プロファイル取得エラー', error);
            
            // RLSエラーの場合は認証問題として扱う
            if (error.code === 'PGRST116' || error.message.includes('RLS')) {
              Logger.supabaseError('GET_PROFILE_STORE', 'RLS権限エラー: トークンが無効または権限不足', error);
            }
            // ネットワークエラーの場合は詳細ログを出力
            if (error.message && error.message.includes('Network request failed')) {
              Logger.supabaseError('GET_PROFILE_STORE', 'ネットワークエラー: Supabaseサーバーへの接続に失敗しました', error);
            }
            return null;
          }

          Logger.supabase('GET_PROFILE_STORE', 'プロファイル取得成功', {
            profileId: data.id,
            role: data.role,
            name: data.name
          });

          return data as StaffProfile;
        } catch (error) {
          Logger.supabaseError('GET_PROFILE_STORE', 'プロファイル取得中に予期しないエラーが発生しました', error);
          
          // ネットワークエラーの詳細ログ
          if (error instanceof Error && error.message.includes('Network request failed')) {
            Logger.supabaseError('GET_PROFILE_STORE', 'ネットワーク接続エラー: インターネット接続またはSupabaseサービスの状態を確認してください', error);
          }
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