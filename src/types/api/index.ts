// APIレスポンスの基本型
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    requestId: string;
  };
}

// グループ関連のAPI型
export interface CreateGroupRequest {
  group_name: string;
  member_count: number;
}

export interface UpdateGroupRequest {
  group_name?: string;
  member_count?: number;
  status?: string;
  nfc_card_idm?: string;
}

export interface GroupSearchRequest {
  query?: string;
  nfc_card_idm?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

// ウェイチング・キュー関連のAPI型
export interface QueueStatus {
  current_calling_number: number;
  daily_prefix: number;
  updated_at: string;
}

export interface WaitInfo {
  your_number: number;
  current_calling: number;
  queue_position: number;
  estimated_wait_minutes: number;
  group_qr_code: string | null;
}

export interface VisitorGroup {
  group_id: string;
  nfc_card_idm: string | null;
  group_name: string;
  member_count: number;
  queue_number: number;
  status: 'registered' | 'waiting' | 'called' | 'entered' | 'completed';
  registered_at: string;
  updated_at: string;
}

export interface GroupsListResponse {
  data: VisitorGroup[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface WaitingStats {
  totalGroups: number;
  totalPeople: number;
  currentWaitTime: string;
}

// 会場管理関連のAPI型
export interface OccupancyStatus {
  max_capacity: number;
  current_occupancy: number;
  occupancy_percentage: number;
  updated_at: string;
}

export interface ControlStatus {
  auto_call_enabled: boolean;
  manual_override: boolean;
  emergency_stop: boolean;
  updated_at: string;
}

export interface VenueInfo {
  occupancy: OccupancyStatus;
  control: ControlStatus;
}

// ゲームスコア関連のAPI型
export interface CreateScoreRequest {
  group_id: string;
  game_type: string;
  score: number;
  metadata?: Record<string, any>;
}

export interface UpdateScoreRequest {
  score: number;
  metadata?: Record<string, any>;
}

// ウェイティングシステム関連のAPI型
export interface QueueCallRequest {
  queue_number: number;
}

export interface VenueCapacityRequest {
  max_capacity: number;
}

export interface VenueEnterRequest {
  group_id: string;
  member_count: number;
}

export interface VenueExitRequest {
  group_id: string;
  member_count: number;
}

// 認証関連のAPI型
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: {
    id: string;
    email: string;
    role: string;
  };
  access_token: string;
  refresh_token: string;
} 