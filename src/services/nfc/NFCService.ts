import { Platform } from 'react-native';
// @ts-ignore - Expo Modules APIの型定義が不完全
import NfcReaderModule from '../../../modules/expo-nfc-reader';

// NfcReaderModuleの型定義
interface NfcReaderModuleInterface {
  scan(): Promise<string>;
}

// 型アサーション
// @ts-ignore - Expo Modules APIの型定義が不完全
const nfcReader = NfcReaderModule as NfcReaderModuleInterface;

export interface NFCCardData {
  id: string;
  type: string;
  readable: boolean;
  records?: Array<{
    type: string;
    value: string;
  }>;
}

export class NFCService {
  private static instance: NFCService;
  private isSupported: boolean = false;
  private isReading: boolean = false;
  private isInitialized: boolean = false;

  private constructor() {
    // 初期化は遅延実行
  }

  public static getInstance(): NFCService {
    if (!NFCService.instance) {
      NFCService.instance = new NFCService();
    }
    return NFCService.instance;
  }

  /**
   * NFCサービスを初期化
   */
  private async initializeNFC(): Promise<void> {
    if (this.isInitialized) return;
    
    try {
      // プラットフォームチェック
      if (Platform.OS === 'web') {
        this.isSupported = false;
        this.isInitialized = true;
        console.log('NFC is not supported on web platform');
        return;
      }
      
      if (Platform.OS !== 'ios' && Platform.OS !== 'android') {
        this.isSupported = false;
        this.isInitialized = true;
        console.log('NFC is not supported on this platform');
        return;
      }
      
      // Expo Modules APIを使用してNFCサポートを確認
      // 実際のNFC読み取りを試行してサポート状況を確認
      this.isSupported = true; // Expo Modules APIでは基本的にサポートされていると仮定
      this.isInitialized = true;
      
      console.log('NFC service initialized successfully');
    } catch (error) {
      console.log('NFC initialization failed:', error);
      this.isSupported = false;
      this.isInitialized = false;
      throw error;
    }
  }


  /**
   * NFCがサポートされているかチェック
   */
  public async isNFCSupported(): Promise<boolean> {
    try {
      await this.initializeNFC();
      return this.isSupported;
    } catch (error) {
      console.log('NFC support check failed:', error);
      return false;
    }
  }

  /**
   * NFC読み取りが実行中かどうかをチェック
   */
  public isNFCReading(): boolean {
    return this.isReading;
  }

  /**
   * NFCカードを読み取り（iOS対応）
   */
  public async readNFCCard(timeout: number = 30000): Promise<NFCCardData | null> {
    // 初期化を確実に実行
    await this.initializeNFC();
    
    if (!this.isSupported) {
      throw new Error('NFC is not supported on this device');
    }

    if (this.isReading) {
      throw new Error('NFC読み取りは既に実行中です');
    }

    this.isReading = true;

    try {
      // タイムアウト設定
      const readPromise = Platform.OS === 'ios' 
        ? this.readNFCIOS() 
        : this.readNFCAndroid();
      
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error('NFC読み取りがタイムアウトしました'));
        }, timeout);
      });

      return await Promise.race([readPromise, timeoutPromise]);
    } catch (error) {
      // エラー時はセッションを確実に終了
      await this.finishSession().catch(() => {});
      throw error;
    } finally {
      this.isReading = false;
    }
  }

  /**
   * iOS用NFC読み取り
   */
  private async readNFCIOS(): Promise<NFCCardData | null> {
    try {
      console.log('iOS NFC reading started');
      
      // Webプラットフォームの場合はエラーを投げる
      if (Platform.OS === 'web') {
        throw new Error('NFC is not supported on web platform');
      }
      
      // Expo Modules APIを使用してNFC読み取り
      const cardId = await nfcReader.scan();
      
      // ユーザーキャンセル（iOS側でresolve(nil)）はnull/undefinedが返る想定
      if (!cardId) {
        console.log('iOS NFC read canceled by user');
        return null;
      }

      // カードデータを構築
      const cardData: NFCCardData = {
        id: this.formatCardId(cardId),
        type: 'FeliCa',
        readable: true,
        records: [],
      };

      console.log('iOS NFC read success:', cardData);
      return cardData;
    } catch (error) {
      console.error('iOS NFC read error:', error);
      throw error;
    }
  }

  /**
   * Android用NFC読み取り
   */
  private async readNFCAndroid(): Promise<NFCCardData | null> {
    try {
      console.log('Android NFC reading started');
      
      // Webプラットフォームの場合はエラーを投げる
      if (Platform.OS === 'web') {
        throw new Error('NFC is not supported on web platform');
      }
      
      // Expo Modules APIを使用してNFC読み取り
      const cardId = await nfcReader.scan();
      
      if (!cardId) {
        throw new Error('NFCタグが読み取れませんでした');
      }

      // カードデータを構築
      const cardData: NFCCardData = {
        id: this.formatCardId(cardId),
        type: 'FeliCa',
        readable: true,
        records: [],
      };

      console.log('Android NFC read success:', cardData);
      return cardData;
    } catch (error) {
      console.error('Android NFC read error:', error);
      throw error;
    }
  }

  /**
   * NFCセッションを終了
   */
  public async finishSession(): Promise<void> {
    try {
      // Expo Modules APIでは自動的にセッション管理される
      console.log('NFC session finished');
    } catch (error) {
      console.error('Error finishing NFC session:', error);
    }
  }

  /**
   * NFCカードIDをフォーマット
   */
  public formatCardId(rawId: string): string {
    // iOSでは通常、16進数のIDが来る
    if (rawId.startsWith('0x')) {
      return rawId.slice(2).toUpperCase();
    }
    // その他の形式のIDも対応
    return rawId.toUpperCase();
  }

  /**
   * プラットフォーム固有の情報を取得
   */
  public getPlatformInfo(): { platform: string; nfcSupported: boolean; version: string } {
    return {
      platform: Platform.OS,
      nfcSupported: this.isSupported,
      version: Platform.Version as string,
    };
  }

  /**
   * 開発ビルドが必要かどうかを確認
   */
  public requiresDevelopmentBuild(): boolean {
    return Platform.OS === 'ios';
  }

}

export default NFCService; 