// APIレスポンスの基本型
export interface ApiResponse<T = any> {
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