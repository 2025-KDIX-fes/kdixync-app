// 環境設定
export const ENV_CONFIG = {
  // 開発環境
  development: {
    SUPABASE_URL: 'https://xhbqfhpxtsrpcikukkyd.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhoYnFmaHB4dHNycGNpa3Vra3lkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzM2NzI4MDAsImV4cCI6MjA0OTI0ODgwMH0.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8',
    API_BASE_URL: 'http://localhost:8787/api/v1',
    API_KEY: 'dev-api-key-placeholder',
    API_TIMEOUT: 10000,
    MAX_RETRY_ATTEMPTS: 3,
    ENABLE_LOGGING: true,
    ENABLE_DEBUG_MODE: true,
  },
  // 本番環境
  production: {
    SUPABASE_URL: 'https://xhbqfhpxtsrpcikukkyd.supabase.co',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhoYnFmaHB4dHNycGNpa3Vra3lkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzM2NzI4MDAsImV4cCI6MjA0OTI0ODgwMH0.Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8Ej8',
    API_BASE_URL: 'https://api.example.com/api/v1',
    API_KEY: 'prod-api-key-placeholder',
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
    API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL || getCurrentConfig().API_BASE_URL,
    API_KEY: process.env.EXPO_PUBLIC_API_KEY || getCurrentConfig().API_KEY,
    API_TIMEOUT: parseInt(process.env.EXPO_PUBLIC_API_TIMEOUT || '') || getCurrentConfig().API_TIMEOUT,
    MAX_RETRY_ATTEMPTS: parseInt(process.env.EXPO_PUBLIC_MAX_RETRY_ATTEMPTS || '') || getCurrentConfig().MAX_RETRY_ATTEMPTS,
    ENABLE_LOGGING: process.env.EXPO_PUBLIC_ENABLE_LOGGING === 'true' || getCurrentConfig().ENABLE_LOGGING,
    ENABLE_DEBUG_MODE: process.env.EXPO_PUBLIC_ENABLE_DEBUG_MODE === 'true' || getCurrentConfig().ENABLE_DEBUG_MODE,
  };
};

// 環境変数をコンソールに出力する関数
export const logEnvironmentVariables = () => {
  const currentEnv = getCurrentEnv();
  const config = getConfigFromEnv();
  
  console.log('='.repeat(60));
  console.log('🔧 KDIX fes Mobile App - 環境変数');
  console.log('='.repeat(60));
  console.log(`📍 現在の環境: ${currentEnv}`);
  console.log('');
  
  console.log('📱 アプリ設定:');
  console.log(`  EXPO_PUBLIC_APP_ENV: ${process.env.EXPO_PUBLIC_APP_ENV || '(未設定 - デフォルト: development)'}`);
  console.log(`  ENABLE_LOGGING: ${config.ENABLE_LOGGING}`);
  console.log(`  ENABLE_DEBUG_MODE: ${config.ENABLE_DEBUG_MODE}`);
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
  
  console.log('🔍 環境変数の詳細:');
  const envVars = [
    'EXPO_PUBLIC_APP_ENV',
    'EXPO_PUBLIC_API_BASE_URL', 
    'EXPO_PUBLIC_API_KEY',
    'EXPO_PUBLIC_API_TIMEOUT',
    'EXPO_PUBLIC_MAX_RETRY_ATTEMPTS',
    'EXPO_PUBLIC_ENABLE_LOGGING',
    'EXPO_PUBLIC_ENABLE_DEBUG_MODE',
    'EXPO_PUBLIC_SUPABASE_URL',
    'EXPO_PUBLIC_SUPABASE_ANON_KEY'
  ];
  
  envVars.forEach(envVar => {
    const value = process.env[envVar];
    if (value) {
      if (envVar.includes('KEY') || envVar.includes('ANON_KEY')) {
        console.log(`  ${envVar}: ${value.substring(0, 20)}... (マスク済み)`);
      } else {
        console.log(`  ${envVar}: ${value}`);
      }
    } else {
      console.log(`  ${envVar}: (未設定 - デフォルト値使用)`);
    }
  });
  
  console.log('='.repeat(60));
}; 