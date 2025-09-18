// ログレベルの定義
export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3,
  VERBOSE = 4,
}

// 環境設定
export const ENV_CONFIG = {
  // 開発環境
  development: {
    SUPABASE_URL: 'https://xhbqfhpxtsrpcikukkyd.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhoYnFmaHB4dHNycGNpa3Vra3lkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUwNzQ4NDUsImV4cCI6MjA3MDY1MDg0NX0.q3-ZFbCYORuIqFJTmilH5-85BXxBUjl4pXgrD1NsudA',
    API_BASE_URL: 'https://dev.kdixync-api.kdixfes.com/api/v1',
    API_KEY: 'dev-api-key-placeholder',
    API_TIMEOUT: 30000, // 30秒に延長
    MAX_RETRY_ATTEMPTS: 3,
    ENABLE_LOGGING: true,
    ENABLE_DEBUG_MODE: true,
    LOG_LEVEL: LogLevel.VERBOSE, // 最も詳細なログレベル
    ENABLE_NETWORK_LOGGING: true, // ネットワークリクエストの詳細ログ
    ENABLE_SUPABASE_LOGGING: true, // Supabase接続の詳細ログ
    ENABLE_ERROR_STACK_TRACE: true, // エラーのスタックトレースを表示
  },
  // 本番環境
  production: {
    SUPABASE_URL: 'https://xjhysusamqpvtfnafpgy.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhqaHlzdXNhbXFwdnRmbmFmcGd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3NjE5NTUsImV4cCI6MjA3MzMzNzk1NX0.L9hQTH8PFmVDyeF2nwPDkxchK81gUZNQHCHzS0eQWXc',
    API_BASE_URL: 'https://prod.kdixync-api.kdixfes.com/api/v1',
    API_KEY: 'prod-api-key-placeholder',
    API_TIMEOUT: 15000,
    MAX_RETRY_ATTEMPTS: 2,
    ENABLE_LOGGING: false,
    ENABLE_DEBUG_MODE: false,
    LOG_LEVEL: LogLevel.ERROR, // エラーのみ表示
    ENABLE_NETWORK_LOGGING: false,
    ENABLE_SUPABASE_LOGGING: false,
    ENABLE_ERROR_STACK_TRACE: false,
  },
};

// 現在の環境を取得（デフォルトは開発環境）
export const getCurrentEnv = (): keyof typeof ENV_CONFIG => {
  // __DEV__はExpoの組み込み変数で、開発モードかどうかを判定
  return __DEV__ ? 'development' : 'production';
};

// 現在の環境設定を取得
export const getCurrentConfig = () => {
  const env = getCurrentEnv();
  return ENV_CONFIG[env];
};

// 設定を取得（ENV_CONFIGから直接取得）
export const getConfig = () => {
  return getCurrentConfig();
};

// 後方互換性のための別名（非推奨）
export const getConfigFromEnv = getConfig;

// 設定情報をコンソールに出力する関数
export const logConfiguration = () => {
  const currentEnv = getCurrentEnv();
  const config = getConfig();
  
  console.log('='.repeat(60));
  console.log('🔧 KDIXync app - アプリケーション設定');
  console.log('='.repeat(60));
  console.log(`📍 現在の環境: ${currentEnv}`);
  console.log(`📍 開発モード: ${__DEV__ ? 'ON' : 'OFF'}`);
  console.log('');
  
  console.log('📱 アプリ設定:');
  console.log(`  ENABLE_LOGGING: ${config.ENABLE_LOGGING}`);
  console.log(`  ENABLE_DEBUG_MODE: ${config.ENABLE_DEBUG_MODE}`);
  console.log(`  LOG_LEVEL: ${LogLevel[config.LOG_LEVEL] || 'INFO'}`);
  console.log(`  ENABLE_NETWORK_LOGGING: ${config.ENABLE_NETWORK_LOGGING}`);
  console.log(`  ENABLE_SUPABASE_LOGGING: ${config.ENABLE_SUPABASE_LOGGING}`);
  console.log(`  ENABLE_ERROR_STACK_TRACE: ${config.ENABLE_ERROR_STACK_TRACE}`);
  console.log('');
  
  console.log('🌐 API設定:');
  console.log(`  API_BASE_URL: ${config.API_BASE_URL}`);
  console.log(`  API_KEY: ${config.API_KEY.substring(0, 20)}... (マスク済み)`);
  console.log(`  API_TIMEOUT: ${config.API_TIMEOUT}ms`);
  console.log(`  MAX_RETRY_ATTEMPTS: ${config.MAX_RETRY_ATTEMPTS}`);
  console.log('');
  
  console.log('🗄️ Supabase設定:');
  console.log(`  SUPABASE_URL: ${config.SUPABASE_URL}`);
  console.log(`  SUPABASE_ANON_KEY: ${config.SUPABASE_ANON_KEY.substring(0, 30)}... (マスク済み)`);
  console.log('');
  
  console.log('💡 設定の取得方法:');
  console.log('  ENV_CONFIGから直接取得（環境変数は使用しません）');
  console.log(`  設定ファイル: src/constants/config.ts`);
  
  console.log('='.repeat(60));
}; 