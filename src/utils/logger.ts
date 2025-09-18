import { getConfig, LogLevel } from '../constants/config';

/**
 * 詳細なログ機能を提供するユーティリティクラス
 */
export class Logger {
  private static config = getConfig();
  private static logLevel = this.config.LOG_LEVEL || LogLevel.INFO;

  /**
   * ログレベルに応じてログを出力するかどうかを判定
   */
  private static shouldLog(level: LogLevel): boolean {
    return level <= this.logLevel && this.config.ENABLE_LOGGING;
  }

  /**
   * ログのプレフィックスを生成
   */
  private static getPrefix(level: string, category: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level}] [${category}]`;
  }

  /**
   * エラーログ（レベル: ERROR）
   */
  static error(category: string, message: string, error?: any, data?: any) {
    if (!this.shouldLog(LogLevel.ERROR)) return;

    const prefix = this.getPrefix('ERROR', category);
    
    if (error instanceof Error && this.config.ENABLE_ERROR_STACK_TRACE) {
      console.error(`${prefix} ${message}`, {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        },
        data,
      });
    } else {
      console.error(`${prefix} ${message}`, error || data);
    }
  }

  /**
   * 警告ログ（レベル: WARN）
   */
  static warn(category: string, message: string, data?: any) {
    if (!this.shouldLog(LogLevel.WARN)) return;

    const prefix = this.getPrefix('WARN', category);
    console.warn(`${prefix} ${message}`, data);
  }

  /**
   * 情報ログ（レベル: INFO）
   */
  static info(category: string, message: string, data?: any) {
    if (!this.shouldLog(LogLevel.INFO)) return;

    const prefix = this.getPrefix('INFO', category);
    console.log(`${prefix} ${message}`, data);
  }

  /**
   * デバッグログ（レベル: DEBUG）
   */
  static debug(category: string, message: string, data?: any) {
    if (!this.shouldLog(LogLevel.DEBUG)) return;

    const prefix = this.getPrefix('DEBUG', category);
    console.log(`${prefix} ${message}`, data);
  }

  /**
   * 詳細ログ（レベル: VERBOSE）
   */
  static verbose(category: string, message: string, data?: any) {
    if (!this.shouldLog(LogLevel.VERBOSE)) return;

    const prefix = this.getPrefix('VERBOSE', category);
    console.log(`${prefix} ${message}`, data);
  }

  /**
   * ネットワークリクエストの詳細ログ
   */
  static networkRequest(method: string, url: string, headers?: any, body?: any) {
    if (!this.config.ENABLE_NETWORK_LOGGING) return;

    this.debug('NETWORK', `🚀 ${method} ${url}`, {
      headers: this.sanitizeHeaders(headers),
      body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    });
  }

  /**
   * ネットワークレスポンスの詳細ログ
   */
  static networkResponse(method: string, url: string, status: number, responseData?: any, duration?: number) {
    if (!this.config.ENABLE_NETWORK_LOGGING) return;

    const statusEmoji = status >= 200 && status < 300 ? '✅' : '❌';
    this.debug('NETWORK', `${statusEmoji} ${method} ${url} - ${status}${duration ? ` (${duration}ms)` : ''}`, {
      response: responseData,
    });
  }

  /**
   * ネットワークエラーの詳細ログ
   */
  static networkError(method: string, url: string, error: any, duration?: number) {
    if (!this.config.ENABLE_NETWORK_LOGGING) return;

    this.error('NETWORK', `💥 ${method} ${url}${duration ? ` (${duration}ms)` : ''}`, error, {
      url,
      method,
      errorType: error?.name || 'Unknown',
      errorMessage: error?.message || 'Unknown error',
    });
  }

  /**
   * Supabase接続の詳細ログ
   */
  static supabase(operation: string, message: string, data?: any) {
    if (!this.config.ENABLE_SUPABASE_LOGGING) return;

    this.debug('SUPABASE', `🗄️ ${operation}: ${message}`, data);
  }

  /**
   * Supabaseエラーの詳細ログ
   */
  static supabaseError(operation: string, message: string, error: any) {
    if (!this.config.ENABLE_SUPABASE_LOGGING) return;

    this.error('SUPABASE', `🗄️ ${operation}: ${message}`, error, {
      operation,
      errorCode: error?.code,
      errorMessage: error?.message,
      errorDetails: error?.details,
      errorHint: error?.hint,
    });
  }

  /**
   * 認証関連の詳細ログ
   */
  static auth(operation: string, message: string, data?: any) {
    this.debug('AUTH', `🔐 ${operation}: ${message}`, data);
  }

  /**
   * 認証エラーの詳細ログ
   */
  static authError(operation: string, message: string, error: any) {
    this.error('AUTH', `🔐 ${operation}: ${message}`, error, {
      operation,
      errorType: error?.name || 'Unknown',
      errorMessage: error?.message || 'Unknown error',
    });
  }

  /**
   * ヘッダーから機密情報を除去
   */
  private static sanitizeHeaders(headers: any): any {
    if (!headers) return headers;

    const sanitized = { ...headers };
    const sensitiveKeys = ['authorization', 'x-api-key', 'cookie', 'set-cookie'];
    
    sensitiveKeys.forEach(key => {
      if (sanitized[key]) {
        sanitized[key] = '***MASKED***';
      }
    });

    return sanitized;
  }

  /**
   * ログ設定をリセット（設定変更時に呼び出し）
   */
  static resetConfig() {
    this.config = getConfig();
    this.logLevel = this.config.LOG_LEVEL || LogLevel.INFO;
  }
}

// 便利な関数としてエクスポート
export const log = Logger;
