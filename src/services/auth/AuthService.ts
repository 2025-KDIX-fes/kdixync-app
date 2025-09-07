import { supabase } from '../supabase/client';
import { StaffProfile } from '../../types/models';
import { getConfigFromEnv } from '../../constants/config';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  user?: StaffProfile;
  accessToken?: string;
  refreshToken?: string;
  error?: string;
}

export class AuthService {
  /**
   * スタッフログイン
   */
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (error) {
        return {
          success: false,
          error: error.message,
        };
      }

      if (!data.user || !data.session) {
        return {
          success: false,
          error: 'ログインに失敗しました',
        };
      }

      // スタッフプロファイルを取得
      const profile = await this.getStaffProfile(data.user.id);
      if (!profile) {
        return {
          success: false,
          error: 'スタッフプロファイルが見つかりません',
        };
      }

      return {
        success: true,
        user: profile,
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '予期しないエラーが発生しました',
      };
    }
  }

  /**
   * ログアウト
   */
  static async logout(): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        return {
          success: false,
          error: error.message,
        };
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '予期しないエラーが発生しました',
      };
    }
  }

  /**
   * 現在のセッションを取得
   */
  static async getCurrentSession() {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        throw error;
      }

      return session;
    } catch (error) {
      console.error('セッション取得エラー:', error);
      return null;
    }
  }

  /**
   * 現在のユーザーを取得
   */
  static async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error) {
        throw error;
      }

      return user;
    } catch (error) {
      console.error('ユーザー取得エラー:', error);
      return null;
    }
  }

  /**
   * スタッフプロファイルを取得
   */
  private static async getStaffProfile(userId: string): Promise<StaffProfile | null> {
    try {
      const { data, error } = await supabase
        .from('staff_profiles')
        .select('*')
        .eq('user_id', userId)  // id → user_id に変更
        .eq('active', true)
        .single();

      if (error) {
        console.error('プロファイル取得エラー:', error);
        return null;
      }

      return data as StaffProfile;
    } catch (error) {
      console.error('プロファイル取得エラー:', error);
      return null;
    }
  }

  /**
   * トークンを更新
   */
  static async refreshToken(): Promise<{ success: boolean; accessToken?: string; error?: string }> {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        return {
          success: false,
          error: error.message,
        };
      }

      if (!data.session) {
        return {
          success: false,
          error: 'セッションが見つかりません',
        };
      }

      return {
        success: true,
        accessToken: data.session.access_token,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '予期しないエラーが発生しました',
      };
    }
  }

  /**
   * 認証状態の変更を監視
   */
  static onAuthStateChange(callback: (event: string, session: any) => void) {
    return supabase.auth.onAuthStateChange(callback);
  }
} 