import { supabase } from '../supabase/client';
import { StaffProfile } from '../../types/models';
import { getConfig } from '../../constants/config';
import { Logger } from '../../utils/logger';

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
    Logger.auth('LOGIN', 'ログイン処理を開始', { email: credentials.email });
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      });

      if (error) {
        Logger.authError('LOGIN', 'ログインに失敗しました', error);
        return {
          success: false,
          error: error.message,
        };
      }

      if (!data.user || !data.session) {
        Logger.authError('LOGIN', 'ユーザーデータまたはセッションが見つかりません', null);
        return {
          success: false,
          error: 'ログインに失敗しました',
        };
      }

      Logger.auth('LOGIN', 'Supabase認証成功、スタッフプロファイルを取得中', { userId: data.user.id });

      // スタッフプロファイルを取得
      const profile = await this.getStaffProfile(data.user.id);
      if (!profile) {
        Logger.authError('LOGIN', 'スタッフプロファイルが見つかりません', null);
        return {
          success: false,
          error: 'スタッフプロファイルが見つかりません',
        };
      }

      Logger.auth('LOGIN', 'ログインが正常に完了しました', { 
        userId: data.user.id,
        profileId: profile.id,
        role: profile.role 
      });

      return {
        success: true,
        user: profile,
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      };
    } catch (error) {
      Logger.authError('LOGIN', 'ログイン処理中に予期しないエラーが発生しました', error);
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
      Logger.authError('GET_SESSION', 'セッション取得エラー', error);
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
      Logger.authError('GET_USER', 'ユーザー取得エラー', error);
      return null;
    }
  }

  /**
   * スタッフプロファイルを取得（外部からも呼び出し可能）
   */
  static async getStaffProfile(userId: string): Promise<StaffProfile | null> {
    Logger.supabase('GET_PROFILE', 'スタッフプロファイルを取得中', { userId });
    
    try {
      const { data, error } = await supabase
        .from('staff_profiles')
        .select('*')
        .eq('user_id', userId)
        .eq('active', true)
        .single();

      if (error) {
        Logger.supabaseError('GET_PROFILE', 'プロファイル取得に失敗しました', error);
        return null;
      }

      const profile = data as unknown as StaffProfile;
      Logger.supabase('GET_PROFILE', 'プロファイル取得成功', { 
        profileId: profile.id,
        role: profile.role,
        name: (profile as any).name 
      });

      return profile;
    } catch (error) {
      Logger.supabaseError('GET_PROFILE', 'プロファイル取得中に予期しないエラーが発生しました', error);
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