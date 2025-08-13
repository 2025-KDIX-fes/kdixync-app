// アプリ全体の定数
export const APP_CONFIG = {
  APP_NAME: 'KDIXfesスタッフアプリ',
  VERSION: '1.0.0',
  BUILD_NUMBER: '1',
} as const;

// ゲーム種別の定数
export const GAME_TYPES = {
  CODE_HUNTER: 'CodeHunter',
  BUG_SWEEPER: 'BugSweeper',
  CLASSROOM_FINDER: 'ClassroomFinder',
  DATA_HUNTING: 'DataHunting',
  NAZOTOKI_RUSH: 'NazotokiRush',
} as const;

// ゲーム種別の日本語名
export const GAME_TYPE_LABELS = {
  [GAME_TYPES.CODE_HUNTER]: 'コードハンター',
  [GAME_TYPES.BUG_SWEEPER]: 'バグスイーパー',
  [GAME_TYPES.CLASSROOM_FINDER]: '講義室、どこですか？',
  [GAME_TYPES.DATA_HUNTING]: 'データハンティング',
  [GAME_TYPES.NAZOTOKI_RUSH]: '謎解きラッシュ',
} as const;

// グループステータスの定数
export const GROUP_STATUS = {
  REGISTERED: 'registered',
  WAITING: 'waiting',
  CALLED: 'called',
  ENTERED: 'entered',
  COMPLETED: 'completed',
} as const;

// グループステータスの日本語名
export const GROUP_STATUS_LABELS = {
  [GROUP_STATUS.REGISTERED]: '登録済み',
  [GROUP_STATUS.WAITING]: '待機中',
  [GROUP_STATUS.CALLED]: '呼び出し中',
  [GROUP_STATUS.ENTERED]: '入場済み',
  [GROUP_STATUS.COMPLETED]: '完了',
} as const;

// スコアの定数
export const SCORE_VALUES = {
  NOT_PLAYED: 0,
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  EXCELLENT: 4,
} as const;

// スコアの日本語名
export const SCORE_LABELS = {
  [SCORE_VALUES.NOT_PLAYED]: '未参加',
  [SCORE_VALUES.LOW]: '低',
  [SCORE_VALUES.MEDIUM]: '普通',
  [SCORE_VALUES.HIGH]: '高',
  [SCORE_VALUES.EXCELLENT]: '優秀',
} as const;

// 行動種別の定数
export const ACTION_TYPES = {
  GAME_START: 'game_start',
  GAME_COMPLETE: 'game_complete',
  CHECK_IN: 'check_in',
  CHECK_OUT: 'check_out',
  CARD_RETURN: 'card_return',
} as const;

// 行動種別の日本語名
export const ACTION_TYPE_LABELS = {
  [ACTION_TYPES.GAME_START]: 'ゲーム開始',
  [ACTION_TYPES.GAME_COMPLETE]: 'ゲーム完了',
  [ACTION_TYPES.CHECK_IN]: 'チェックイン',
  [ACTION_TYPES.CHECK_OUT]: 'チェックアウト',
  [ACTION_TYPES.CARD_RETURN]: 'カード返却',
} as const;

// スタッフロールの定数
export const STAFF_ROLES = {
  STAFF: 'staff',
  MANAGER: 'manager',
  ADMIN: 'admin',
} as const;

// スタッフロールの日本語名
export const STAFF_ROLE_LABELS = {
  [STAFF_ROLES.STAFF]: 'スタッフ',
  [STAFF_ROLES.MANAGER]: 'マネージャー',
  [STAFF_ROLES.ADMIN]: '管理者',
} as const;

// API関連の定数
export const API_CONFIG = {
  BASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
  ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
  TIMEOUT: 10000,
  RETRY_ATTEMPTS: 3,
} as const;

// ナビゲーション関連の定数
export const NAVIGATION = {
  AUTH_STACK: 'AuthStack',
  MAIN_STACK: 'MainStack',
  GROUPS_STACK: 'GroupsStack',
  GAMES_STACK: 'GamesStack',
  QUEUE_STACK: 'QueueStack',
  ANALYTICS_STACK: 'AnalyticsStack',
  SETTINGS_STACK: 'SettingsStack',
} as const;

// 画面名の定数
export const SCREEN_NAMES = {
  LOGIN: 'Login',
  REGISTER: 'Register',
  HOME: 'Home',
  GROUP_LIST: 'GroupList',
  GROUP_DETAIL: 'GroupDetail',
  GROUP_SEARCH: 'GroupSearch',
  GAME_SCORES: 'GameScores',
  GAME_RANKING: 'GameRanking',
  QUEUE_STATUS: 'QueueStatus',
  VENUE_CAPACITY: 'VenueCapacity',
  ANALYTICS: 'Analytics',
  SETTINGS: 'Settings',
  PROFILE: 'Profile',
} as const; 