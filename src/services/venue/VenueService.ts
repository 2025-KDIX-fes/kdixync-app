import { ApiClient } from '../api/ApiClient';
import { ApiResponse, OccupancyStatus, ControlStatus, VenueInfo } from '../../types/api';

/**
 * 会場管理サービス
 * 会場の人数状況、制御状態、統計情報などを管理
 */
export class VenueService {
  private static cache: {
    venueInfo?: {
      data: VenueInfo;
      timestamp: number;
    };
  } = {};

  private static readonly CACHE_DURATION = 30 * 1000; // 30秒間キャッシュ

  /**
   * デバッグログ出力
   */
  private static log(message: string, data?: any) {
    console.log(`[VenueService] ${message}`, data || '');
  }

  /**
   * エラーログ出力
   */
  private static logError(message: string, error?: any) {
    console.error(`[VenueService] ${message}`, error || '');
  }

  /**
   * キャッシュが有効かチェック
   */
  private static isCacheValid(timestamp: number): boolean {
    return Date.now() - timestamp < this.CACHE_DURATION;
  }

  /**
   * 会場情報を取得（キャッシュ付き）
   */
  static async getVenueInfo(useCache: boolean = true): Promise<ApiResponse<VenueInfo>> {
    try {
      // キャッシュチェック
      if (useCache && this.cache.venueInfo && this.isCacheValid(this.cache.venueInfo.timestamp)) {
        this.log('Returning cached venue information');
        return {
          success: true,
          data: this.cache.venueInfo.data,
        };
      }

      this.log('Fetching fresh venue information from API');
      
      // APIから取得
      const response = await ApiClient.getVenueInfo();
      
      if (response.success && response.data) {
        // キャッシュに保存
        this.cache.venueInfo = {
          data: response.data,
          timestamp: Date.now(),
        };
        
        this.log('Venue information cached successfully');
        return response;
      }

      this.logError('Failed to fetch venue information', response.error);
      return response;
    } catch (error) {
      this.logError('Error in getVenueInfo', error);
      return {
        success: false,
        error: {
          code: 'VENUE_SERVICE_ERROR',
          message: '会場情報の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  /**
   * 会場の収容状況のみを取得
   */
  static async getOccupancyStatus(): Promise<ApiResponse<OccupancyStatus>> {
    try {
      this.log('Fetching occupancy status');
      return await ApiClient.getVenueOccupancy();
    } catch (error) {
      this.logError('Error fetching occupancy status', error);
      return {
        success: false,
        error: {
          code: 'OCCUPANCY_SERVICE_ERROR',
          message: '会場収容状況の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  /**
   * 会場の制御状態のみを取得
   */
  static async getControlStatus(): Promise<ApiResponse<ControlStatus>> {
    try {
      this.log('Fetching control status');
      return await ApiClient.getVenueControlStatus();
    } catch (error) {
      this.logError('Error fetching control status', error);
      return {
        success: false,
        error: {
          code: 'CONTROL_SERVICE_ERROR',
          message: '会場制御状態の取得に失敗しました',
          timestamp: new Date().toISOString(),
          requestId: '',
        },
      };
    }
  }

  /**
   * 会場の利用率を計算
   */
  static calculateOccupancyPercentage(currentOccupancy: number, maxCapacity: number): number {
    if (maxCapacity <= 0) return 0;
    return Math.round((currentOccupancy / maxCapacity) * 100);
  }

  /**
   * 会場状況のサマリーテキストを生成
   */
  static generateVenueStatusText(venueInfo: VenueInfo): string {
    const { occupancy, control } = venueInfo;
    const percentage = this.calculateOccupancyPercentage(
      occupancy.current_occupancy,
      occupancy.max_capacity
    );

    let statusText = `現在 ${occupancy.current_occupancy}/${occupancy.max_capacity}人 (${percentage}%)`;

    if (control.emergency_stop) {
      statusText += ' - 緊急停止中';
    } else if (control.manual_override) {
      statusText += ' - 手動制御中';
    } else if (control.auto_call_enabled) {
      statusText += ' - 自動呼び出し中';
    }

    return statusText;
  }

  /**
   * 会場の混雑状況を判定
   */
  static getOccupancyLevel(currentOccupancy: number, maxCapacity: number): 'low' | 'medium' | 'high' | 'full' {
    const percentage = this.calculateOccupancyPercentage(currentOccupancy, maxCapacity);
    
    if (percentage >= 100) return 'full';
    if (percentage >= 80) return 'high';
    if (percentage >= 50) return 'medium';
    return 'low';
  }

  /**
   * 混雑レベルに応じた色を取得
   */
  static getOccupancyColor(level: 'low' | 'medium' | 'high' | 'full'): string {
    switch (level) {
      case 'low': return '#4CAF50'; // 緑
      case 'medium': return '#FF9800'; // オレンジ
      case 'high': return '#F44336'; // 赤
      case 'full': return '#9C27B0'; // 紫
      default: return '#757575'; // グレー
    }
  }

  /**
   * キャッシュをクリア
   */
  static clearCache(): void {
    this.cache = {};
    this.log('Venue service cache cleared');
  }

  /**
   * 会場情報を強制更新
   */
  static async refreshVenueInfo(): Promise<ApiResponse<VenueInfo>> {
    this.log('Force refreshing venue information');
    this.clearCache();
    return this.getVenueInfo(false);
  }
}
