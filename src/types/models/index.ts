// 来場グループの型定義は src/types/api/index.ts に統一
// VisitorGroupはAPI型定義から再エクスポート
export type { VisitorGroup } from '../api';

// ゲームスコアの型定義
export interface GameScore {
  id: string;
  group_id: string;
  game_type: 'CodeHunter' | 'BugSweeper' | 'ClassroomFinder' | 'DataHunting' | 'NazotokiRush';
  score: 0 | 1 | 2 | 3 | 4;
  played_at: string;
  metadata: Record<string, any>;
}

// グループ行動ログの型定義
export interface GroupAction {
  id: string;
  group_id: string;
  action_type: 'game_start' | 'game_complete' | 'check_in' | 'check_out' | 'card_return';
  timestamp: string;
  details: Record<string, any>;
}

// スタッフプロファイルの型定義
export interface StaffProfile {
  id: string;
  user_id: string;  // id → user_id に変更
  staff_id: string;
  display_name: string;
  role: 'staff' | 'manager' | 'admin';
  department?: string;
  permissions: Record<string, any>;
  active: boolean;
  created_at: string;
  updated_at: string;
}

// ウェイティングシステムの型定義
export interface QueueStatus {
  id: string;
  current_calling_number: number;
  daily_prefix: number;
  updated_at: string;
}

export interface VenueCapacity {
  id: string;
  max_capacity: number;
  current_occupancy: number;
  auto_call_enabled: boolean;
  manual_override: boolean;
  updated_at: string;
} 