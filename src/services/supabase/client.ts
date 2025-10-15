import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';
import { getConfig } from '../../constants/config';
import { Platform } from 'react-native';

// SecureStore アダプター（iOS/Android用）
const ExpoSecureStoreAdapter = {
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
};

// Supabaseクライアントの設定
const supabaseUrl = getConfig().SUPABASE_URL;
const supabaseAnonKey = getConfig().SUPABASE_ANON_KEY;

// 設定チェック - 設定がない場合はエラーをthrow
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase設定が見つかりません。SUPABASE_URLとSUPABASE_ANON_KEYを設定してください。'
  );
}

// Supabaseクライアントを初期化（必ず成功する前提）
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// 認証状態の型定義
export type AuthChangeEvent = 
  | 'INITIAL_SESSION'
  | 'SIGNED_IN'
  | 'SIGNED_OUT'
  | 'TOKEN_REFRESHED'
  | 'USER_UPDATED'
  | 'USER_DELETED'
  | 'MFA_CHALLENGE_VERIFIED'; 