// 環境設定
export const ENV_CONFIG = {
  // 開発環境
  development: {
    SUPABASE_URL: 'https://your-dev-project.supabase.co',
    SUPABASE_ANON_KEY: 'your-dev-anon-key',
    API_TIMEOUT: 10000,
    MAX_RETRY_ATTEMPTS: 3,
    ENABLE_LOGGING: true,
    ENABLE_DEBUG_MODE: true,
  },
  // 本番環境
  production: {
    SUPABASE_URL: 'https://your-prod-project.supabase.co',
    SUPABASE_ANON_KEY: 'your-prod-anon-key',
    API_TIMEOUT: 15000,
    MAX_RETRY_ATTEMPTS: 2,
    ENABLE_LOGGING: false,
    ENABLE_DEBUG_MODE: false,
  },
};

// 現在の環境を取得
export const getCurrentEnv = () => {
  return process.env.EXPO_PUBLIC_APP_ENV || 'development';
};

// 現在の環境設定を取得
export const getCurrentConfig = () => {
  const env = getCurrentEnv();
  return ENV_CONFIG[env as keyof typeof ENV_CONFIG] || ENV_CONFIG.development;
};

// 環境変数から設定を取得
export const getConfigFromEnv = () => {
  return {
    SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || getCurrentConfig().SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || getCurrentConfig().SUPABASE_ANON_KEY,
    API_TIMEOUT: parseInt(process.env.EXPO_PUBLIC_API_TIMEOUT || '') || getCurrentConfig().API_TIMEOUT,
    MAX_RETRY_ATTEMPTS: parseInt(process.env.EXPO_PUBLIC_MAX_RETRY_ATTEMPTS || '') || getCurrentConfig().MAX_RETRY_ATTEMPTS,
    ENABLE_LOGGING: process.env.EXPO_PUBLIC_ENABLE_LOGGING === 'true' || getCurrentConfig().ENABLE_LOGGING,
    ENABLE_DEBUG_MODE: process.env.EXPO_PUBLIC_ENABLE_DEBUG_MODE === 'true' || getCurrentConfig().ENABLE_DEBUG_MODE,
  };
}; 