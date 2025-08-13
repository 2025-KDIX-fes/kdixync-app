import { NavigatorScreenParams } from '@react-navigation/native';

// 認証スタックのパラメータ
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

// ボトムタブナビゲーションのパラメータ
export type BottomTabParamList = {
  Home: undefined;
  Search: undefined;
  Status: undefined;
  Settings: undefined;
};

// メインスタックのパラメータ
export type MainStackParamList = {
  Auth: undefined;
  BottomTabs: undefined;
};

// グループ管理スタックのパラメータ
export type GroupsStackParamList = {
  GroupList: undefined;
  GroupDetail: { groupId: string };
  GroupSearch: undefined;
  GroupCreate: undefined;
  GroupEdit: { groupId: string };
};

// ゲーム管理スタックのパラメータ
export type GamesStackParamList = {
  GameScores: undefined;
  GameRanking: { gameType?: string };
  GameDetail: { gameType: string; groupId?: string };
};

// ウェイティングシステムスタックのパラメータ
export type QueueStackParamList = {
  QueueStatus: undefined;
  VenueCapacity: undefined;
  QueueControl: undefined;
};

// 分析スタックのパラメータ
export type AnalyticsStackParamList = {
  Analytics: undefined;
  RealtimeStats: undefined;
  GroupProgress: undefined;
};

// 設定スタックのパラメータ
export type SettingsStackParamList = {
  Settings: undefined;
  Profile: undefined;
  About: undefined;
};

// ルートナビゲーションのパラメータ
export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainStackParamList>;
}; 