import { getConfig } from '../../constants/config';
import { useAuthStore } from '../../store/authStore';
import { Logger } from '../../utils/logger';
import { 
  ApiResponse, 
  QueueStatus, 
  WaitInfo, 
  VisitorGroup, 
  GroupsListResponse,
  WaitingStats,
  OccupancyStatus,
  ControlStatus,
  VenueInfo,
  RealtimeAnalytics,
  GameSystemsHealth,
  GroupGameStatusResponse
} from '../../types/api';

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
}

export class ApiClient {
  private static baseUrl = getConfig().API_BASE_URL;
  private static timeout = getConfig().API_TIMEOUT;
  private static enableLogging = getConfig().ENABLE_LOGGING;

  /**
   * デバッグログ出力（後方互換性のため残す）
   */
  private static log(message: string, data?: any) {
    Logger.debug('API_CLIENT', message, data);
  }

  /**
   * エラーログ出力（後方互換性のため残す）
   */
  private static logError(message: string, error?: any) {
    Logger.error('API_CLIENT', message, error);
  }

  /**
   * APIリクエストを実行
   */
  static async request<T>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const {
      method = 'GET',
      headers = {},
      body,
      timeout = this.timeout,
    } = options;

    const fullUrl = `${this.baseUrl}${endpoint}`;
    const startTime = Date.now();
    
    // 詳細なネットワークログ
    Logger.networkRequest(method, fullUrl, headers, body);

    try {
      // 認証トークンを取得
      const { accessToken, isAuthenticated, refreshAuthToken } = useAuthStore.getState();
      
      // リクエストヘッダーを設定
      const requestHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        ...headers,
      };

      // スタッフアプリはJWT認証のみを使用
      if (accessToken && isAuthenticated) {
        // トークンの有効期限チェック（JWTデコードで確認）
        let shouldUseToken = true;
        try {
          const tokenParts = accessToken.split('.');
          if (tokenParts.length !== 3) {
            this.logError('Invalid JWT token format - not using token');
            shouldUseToken = false;
          } else {
            const tokenPayload = JSON.parse(atob(tokenParts[1]));
            const currentTime = Math.floor(Date.now() / 1000);
            
            // トークンが既に期限切れの場合
            if (tokenPayload.exp && tokenPayload.exp < currentTime) {
              this.log('Token expired, attempting refresh');
              const refreshSuccess = await refreshAuthToken();
              if (refreshSuccess) {
                const { accessToken: newToken } = useAuthStore.getState();
                if (newToken) {
                  requestHeaders['Authorization'] = `Bearer ${newToken}`;
                  this.log('Using refreshed JWT authentication (expired token)', { 
                    tokenLength: newToken.length 
                  });
                } else {
                  this.logError('Token refresh succeeded but no new token available');
                  shouldUseToken = false;
                }
              } else {
                this.logError('Token refresh failed - expired token cannot be used');
                shouldUseToken = false;
              }
            }
            // トークンが5分以内に期限切れの場合は事前更新
            else if (tokenPayload.exp && (tokenPayload.exp - currentTime) < 300) {
              this.log('Token expiring soon, attempting refresh');
              const refreshSuccess = await refreshAuthToken();
              if (refreshSuccess) {
                const { accessToken: newToken } = useAuthStore.getState();
                if (newToken) {
                  requestHeaders['Authorization'] = `Bearer ${newToken}`;
                  this.log('Using refreshed JWT authentication', { 
                    tokenLength: newToken.length,
                    isAuthenticated 
                  });
                } else {
                  // リフレッシュ成功したが新トークンがない場合は既存トークンを使用
                  requestHeaders['Authorization'] = `Bearer ${accessToken}`;
                  this.log('Token refresh succeeded but using existing token');
                }
              } else {
                // リフレッシュ失敗時は既存トークンをそのまま使用
                this.log('Token refresh failed, using existing token');
                requestHeaders['Authorization'] = `Bearer ${accessToken}`;
              }
            } else {
              requestHeaders['Authorization'] = `Bearer ${accessToken}`;
              this.log('Using JWT authentication', { 
                tokenLength: accessToken.length,
                isAuthenticated,
                expiresIn: tokenPayload.exp ? (tokenPayload.exp - currentTime) : 'unknown'
              });
            }
          }
        } catch (tokenParseError) {
          // トークンのパースに失敗した場合は無効なトークンとして扱う
          this.logError('Failed to parse JWT token - invalid token format', tokenParseError);
          shouldUseToken = false;
        }
        
        // トークンが無効な場合は認証なしでリクエスト
        if (!shouldUseToken) {
          this.log('Proceeding without authentication due to invalid token');
        }
      } else {
        this.log('No authentication - accessing public endpoints', {
          hasToken: !!accessToken,
          isAuthenticated
        });
      }

      // React Native対応のタイムアウト実装
      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, timeout);

      // リクエストオプションを設定
      const requestOptions: RequestInit = {
        method,
        headers: requestHeaders,
        signal: controller.signal,
      };

      // ボディがある場合は追加
      if (body && method !== 'GET') {
        requestOptions.body = JSON.stringify(body);
      }

      try {
        // APIリクエストを実行
        const response = await fetch(fullUrl, requestOptions);
        
        // タイムアウトをクリア
        clearTimeout(timeoutId);
        
        const duration = Date.now() - startTime;
        Logger.networkResponse(method, fullUrl, response.status, undefined, duration);

        // レスポンスを処理
        if (!response.ok) {
          // エラーレスポンスを取得
          let errorData: any = {};
          try {
            errorData = await response.json();
          } catch (parseError) {
            this.logError('Failed to parse error response', parseError);
          }

          // 認証エラーの場合
          if (response.status === 401) {
            this.logError('Authentication error - invalid or missing credentials');
            
            // トークンリフレッシュを試行
            const { isAuthenticated } = useAuthStore.getState();
            if (isAuthenticated) {
              this.log('Attempting to refresh token after 401 error');
              const refreshSuccess = await refreshAuthToken();
              
              if (!refreshSuccess) {
                // リフレッシュ失敗時はログアウト
                this.logError('Token refresh failed after 401 - forcing logout');
                const { logout } = useAuthStore.getState();
                await logout();
              }
            }
            
            return {
              success: false,
              error: {
                code: 'UNAUTHORIZED',
                message: '認証情報が無効です。再度ログインしてください。',
                timestamp: new Date().toISOString(),
                requestId: errorData.error?.requestId || errorData.requestId || '',
              },
            };
          }

          // その他のエラー
          const error = {
            code: errorData.error?.code || errorData.code || 'HTTP_ERROR',
            message: errorData.error?.message || errorData.message || `HTTP ${response.status} エラー`,
            timestamp: new Date().toISOString(),
            requestId: errorData.error?.requestId || errorData.requestId || '',
          };
          
          this.logError('API error', error);
          
          return {
            success: false,
            error,
          };
        }

        // 成功レスポンス
        const data = await response.json();
        Logger.networkResponse(method, fullUrl, response.status, data, duration);
        
        // APIレスポンスの構造を確認して適切にデータを返す
        if (data && typeof data === 'object') {
          // 標準的なAPIレスポンス形式 { success: true, data: ... }
          if (data.success && data.data !== undefined) {
            return {
              success: true,
              data: data.data,
            };
          }
          // dataプロパティがない場合は、レスポンス全体をデータとして扱う
          else if (data.success === undefined) {
            return {
              success: true,
              data: data,
            };
          }
          // successがfalseの場合
          else if (data.success === false) {
            return {
              success: false,
              error: data.error || {
                code: 'API_ERROR',
                message: 'APIエラーが発生しました',
                timestamp: new Date().toISOString(),
                requestId: '',
              },
            };
          }
        }
        
        // フォールバック: レスポンス全体を返す
        return {
          success: true,
          data: data,
        };
      } catch (fetchError) {
        // タイムアウトをクリア
        clearTimeout(timeoutId);
        const duration = Date.now() - startTime;
        Logger.networkError(method, fullUrl, fetchError, duration);
        throw fetchError;
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      
      // ネットワークエラーやタイムアウト
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          Logger.networkError(method, fullUrl, error, duration);
          return {
            success: false,
            error: {
              code: 'TIMEOUT',
              message: `リクエストがタイムアウトしました（${timeout}ms）`,
              timestamp: new Date().toISOString(),
              requestId: '',
            },
          };
        }
      }

      Logger.networkError(method, fullUrl, error, duration);
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: 'ネットワークエラーが発生しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  /**
   * GETリクエスト
   */
  static async get<T>(endpoint: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET', headers });
  }

  /**
   * POSTリクエスト
   */
  static async post<T>(endpoint: string, body: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'POST', body, headers });
  }

  /**
   * PUTリクエスト
   */
  static async put<T>(endpoint: string, body: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'PUT', body, headers });
  }

  /**
   * DELETEリクエスト
   */
  static async delete<T>(endpoint: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE', headers });
  }

  /**
   * PATCHリクエスト
   */
  static async patch<T>(endpoint: string, body: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'PATCH', body, headers });
  }

  // === ウェイチング・キュー関連 API ===

  /**
   * APIヘルスチェック
   */
  static async healthCheck(): Promise<ApiResponse<any>> {
    return this.get('/health');
  }

  /**
   * 現在のキュー状況を取得
   */
  static async getQueueStatus(): Promise<ApiResponse<QueueStatus>> {
    return this.get<QueueStatus>('/queue/status');
  }

  /**
   * 特定グループの待ち情報を取得
   */
  static async getWaitInfo(groupId: string): Promise<ApiResponse<WaitInfo>> {
    return this.get<WaitInfo>(`/groups/${groupId}/wait-info`);
  }

  /**
   * グループ一覧を取得
   */
  static async getGroups(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<ApiResponse<GroupsListResponse>> {
    const searchParams = new URLSearchParams();
    
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.status) searchParams.append('status', params.status);
    if (params?.search) searchParams.append('search', params.search);

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/groups?${queryString}` : '/groups';
    
    return this.get<GroupsListResponse>(endpoint);
  }

  /**
   * NFCカードIDからグループを検索
   */
  static async getGroupByNFC(nfcCardIdm: string): Promise<ApiResponse<VisitorGroup>> {
    this.log('Searching group by NFC card', { nfcCardIdm });
    
    try {
      const response = await this.get<VisitorGroup>(`/groups/nfc/${encodeURIComponent(nfcCardIdm)}`);
      
      this.log('NFC search response received', {
        success: response.success,
        hasData: !!response.data,
        groupId: response.data?.group_id
      });
      
      return response;
    } catch (error) {
      this.logError('Failed to search group by NFC', error);
      throw error;
    }
  }

  /**
   * NFCカードIDからゲームプレイ状況のみを取得（高速版）
   */
  static async getGroupGameStatus(nfcCardIdm: string): Promise<ApiResponse<GroupGameStatusResponse>> {
    this.log('Fetching group game status by NFC card', { nfcCardIdm });
    
    try {
      const response = await this.get<GroupGameStatusResponse>(`/groups/nfc/${encodeURIComponent(nfcCardIdm)}/game-status`);
      
      this.log('Game status response received', {
        success: response.success,
        hasData: !!response.data,
        groupId: response.data?.group_id,
        gamesPlayed: response.data?.games_played
      });
      
      return response;
    } catch (error) {
      this.logError('Failed to fetch group game status', error);
      throw error;
    }
  }

  /**
   * グループ名で検索（getGroupsのラッパー）
   */
  static async searchGroupsByName(groupName: string, options?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<ApiResponse<GroupsListResponse>> {
    this.log('Searching groups by name', { groupName, options });
    
    try {
      const response = await this.getGroups({
        search: groupName,
        page: options?.page || 1,
        limit: options?.limit || 20,
        status: options?.status
      });
      
      this.log('Name search response received', {
        success: response.success,
        hasData: !!response.data,
        resultCount: response.data?.data?.length || 0
      });
      
      return response;
    } catch (error) {
      this.logError('Failed to search groups by name', error);
      throw error;
    }
  }

  /**
   * 待機中のグループ数と人数を計算
   */
  static async getWaitingStats(): Promise<ApiResponse<WaitingStats>> {
    try {
      this.log('Fetching waiting statistics');
      
      // 待機中のグループ一覧を取得
      const groupsResponse = await this.getGroups({ 
        status: 'waiting',
        limit: 100 // 十分に大きな値で全ての待機グループを取得
      });

      this.log('Groups response received', {
        success: groupsResponse.success,
        hasData: !!groupsResponse.data,
        dataStructure: groupsResponse.data ? Object.keys(groupsResponse.data) : 'no data',
        fullResponse: groupsResponse
      });

      if (!groupsResponse.success || !groupsResponse.data) {
        this.logError('Failed to fetch waiting groups', groupsResponse.error);
        return {
          success: false,
          error: groupsResponse.error || {
            code: 'DATA_ERROR',
            message: 'グループデータの取得に失敗しました',
            timestamp: new Date().toISOString(),
            requestId: '',
          },
        };
      }

      // APIレスポンスの構造を確認
      let waitingGroups: any[] = [];
      
      if (Array.isArray(groupsResponse.data)) {
        // dataが直接配列の場合
        waitingGroups = groupsResponse.data;
        this.log('Groups data is direct array', { length: waitingGroups.length });
      } else if (groupsResponse.data.data && Array.isArray(groupsResponse.data.data)) {
        // data.dataが配列の場合
        waitingGroups = groupsResponse.data.data;
        this.log('Groups data is nested array', { length: waitingGroups.length });
      } else {
        this.logError('Unexpected groups response structure', groupsResponse.data);
        return {
          success: false,
          error: {
            code: 'DATA_STRUCTURE_ERROR',
            message: 'APIレスポンスの構造が予期されたものと異なります',
            timestamp: new Date().toISOString(),
            requestId: '',
          },
        };
      }

      const totalGroups = waitingGroups.length;
      const totalPeople = waitingGroups.reduce((sum, group) => {
        const memberCount = group.member_count || 0;
        return sum + memberCount;
      }, 0);

      this.log(`Found ${totalGroups} waiting groups with ${totalPeople} people`);

      // 現在のキュー状況を取得して待ち時間を計算
      const queueResponse = await this.getQueueStatus();
      let estimatedWaitTime = '計算中...';

      this.log('Queue response received', {
        success: queueResponse.success,
        hasData: !!queueResponse.data,
        queueData: queueResponse.data
      });

      if (queueResponse.success && queueResponse.data) {
        const currentCalling = queueResponse.data.current_calling_number;
        this.log(`Current calling number: ${currentCalling}`);
        
        if (waitingGroups.length > 0) {
          // 最も小さい待ち番号を取得
          const queueNumbers = waitingGroups
            .map(g => g.queue_number)
            .filter(num => typeof num === 'number');
            
          if (queueNumbers.length > 0) {
            const nextQueueNumber = Math.min(...queueNumbers);
            const queuePosition = nextQueueNumber - currentCalling;
            
            if (queuePosition > 0) {
              // 1グループあたり約5分と仮定
              const estimatedMinutes = queuePosition * 5;
              estimatedWaitTime = `約${estimatedMinutes}分`;
            } else {
              estimatedWaitTime = '呼び出し中';
            }
          } else {
            estimatedWaitTime = '待機なし';
          }
        } else {
          estimatedWaitTime = '待機なし';
        }
      } else {
        this.logError('Failed to fetch queue status', queueResponse.error);
        // キュー状況が取得できない場合は推定値を使用
        if (totalGroups > 0) {
          const estimatedMinutes = totalGroups * 5;
          estimatedWaitTime = `約${estimatedMinutes}分（推定）`;
        } else {
          estimatedWaitTime = '待機なし';
        }
      }

      const result = {
        totalGroups,
        totalPeople,
        currentWaitTime: estimatedWaitTime,
      };

      this.log('Waiting stats calculated', result);

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      this.logError('Error calculating waiting statistics', error);
      return {
        success: false,
        error: {
          code: 'CALCULATION_ERROR',
          message: '待機統計の計算に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  // === 会場管理関連 API ===

  /**
   * 現在の会場人数状況を取得
   */
  static async getVenueOccupancy(): Promise<ApiResponse<OccupancyStatus>> {
    try {
      this.log('Fetching venue occupancy status');
      return this.get<OccupancyStatus>('/venue/occupancy');
    } catch (error) {
      this.logError('Error fetching venue occupancy', error);
      return {
        success: false,
        error: {
          code: 'VENUE_OCCUPANCY_ERROR',
          message: '会場人数状況の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  /**
   * 会場制御状態を取得
   */
  static async getVenueControlStatus(): Promise<ApiResponse<ControlStatus>> {
    try {
      this.log('Fetching venue control status');
      return this.get<ControlStatus>('/venue/control-status');
    } catch (error) {
      this.logError('Error fetching venue control status', error);
      return {
        success: false,
        error: {
          code: 'VENUE_CONTROL_ERROR',
          message: '会場制御状態の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  /**
   * 会場情報（人数状況と制御状態）を統合取得
   */
  static async getVenueInfo(): Promise<ApiResponse<VenueInfo>> {
    try {
      this.log('Fetching comprehensive venue information');
      
      // 並行して両方のAPIを呼び出し
      const [occupancyResponse, controlResponse] = await Promise.all([
        this.getVenueOccupancy(),
        this.getVenueControlStatus(),
      ]);

      this.log('Venue API responses received', {
        occupancySuccess: occupancyResponse.success,
        controlSuccess: controlResponse.success,
      });

      // 両方成功した場合
      if (occupancyResponse.success && controlResponse.success && 
          occupancyResponse.data && controlResponse.data) {
        
        const venueInfo: VenueInfo = {
          occupancy: occupancyResponse.data,
          control: controlResponse.data,
        };

        this.log('Venue information compiled successfully', venueInfo);
        
        return {
          success: true,
          data: venueInfo,
        };
      }

      // 片方でも失敗した場合
      const failedService = !occupancyResponse.success ? 'occupancy' : 'control';
      const error = !occupancyResponse.success ? occupancyResponse.error : controlResponse.error;
      
      this.logError(`Failed to fetch venue ${failedService}`, error);
      
      return {
        success: false,
        error: error || {
          code: 'VENUE_INFO_ERROR',
          message: '会場情報の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    } catch (error) {
      this.logError('Error fetching venue information', error);
      return {
        success: false,
        error: {
          code: 'VENUE_INFO_ERROR',
          message: '会場情報の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  // === 分析・統計関連 API ===

  /**
   * リアルタイム統計情報を取得
   */
  static async getRealtimeAnalytics(): Promise<ApiResponse<RealtimeAnalytics>> {
    try {
      this.log('Fetching realtime analytics');
      return this.get<RealtimeAnalytics>('/analytics/realtime');
    } catch (error) {
      this.logError('Error fetching realtime analytics', error);
      return {
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'リアルタイム統計の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  /**
   * ゲームシステムのヘルス状況を取得
   */
  static async getGameSystemsHealth(): Promise<ApiResponse<GameSystemsHealth>> {
    try {
      this.log('Fetching game systems health');
      return this.get<GameSystemsHealth>('/health/games');
    } catch (error) {
      this.logError('Error fetching game systems health', error);
      return {
        success: false,
        error: {
          code: 'GAME_HEALTH_ERROR',
          message: 'ゲームシステム状況の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }
}