import { Platform } from 'react-native';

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

  private constructor() {
    this.checkNFCSupport();
  }

  public static getInstance(): NFCService {
    if (!NFCService.instance) {
      NFCService.instance = new NFCService();
    }
    return NFCService.instance;
  }

  /**
   * NFCサポート状況を確認
   */
  private async checkNFCSupport(): Promise<void> {
    try {
      // iOSではNFCサポートを確認
      if (Platform.OS === 'ios') {
        // iOS 13+でNFCがサポートされているかチェック
        const iosVersion = parseInt(Platform.Version as string, 10);
        this.isSupported = iosVersion >= 13;
      } else {
        // AndroidではNFCが利用可能かチェック
        this.isSupported = true; // 仮の実装
      }
    } catch (error) {
      console.log('NFC not supported:', error);
      this.isSupported = false;
    }
  }

  /**
   * NFCがサポートされているかチェック
   */
  public isNFCSupported(): boolean {
    return this.isSupported;
  }

  /**
   * NFCカードを読み取り（iOS対応）
   */
  public async readNFCCard(): Promise<NFCCardData | null> {
    if (!this.isSupported) {
      throw new Error('NFC is not supported on this device');
    }

    try {
      if (Platform.OS === 'ios') {
        // iOS用のNFC読み取り（開発ビルドが必要）
        return await this.readNFCIOS();
      } else {
        // Android用のNFC読み取り
        return await this.readNFCAndroid();
      }
    } catch (error) {
      console.error('NFC read error:', error);
      throw error;
    }
  }

  /**
   * iOS用NFC読み取り
   */
  private async readNFCIOS(): Promise<NFCCardData | null> {
    try {
      // iOSではexpo-nfcを使用（開発ビルドが必要）
      // 現在はモック実装
      console.log('iOS NFC reading - requires development build');
      
      // モックデータを返す（実際の実装ではexpo-nfcを使用）
      const mockCardData: NFCCardData = {
        id: 'iOS_MOCK_CARD_001',
        type: 'MIFARE',
        readable: true,
        records: [
          {
            type: 'text',
            value: 'Mock NFC Card Data',
          },
        ],
      };

      // 実際の実装では以下のようになります：
      // const NFC = await import('expo-nfc');
      // await NFC.startSession({...});
      // const tag = await NFC.readTag();
      // await NFC.finishSession();

      return mockCardData;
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
      // Android用のNFC読み取り（現在はモック実装）
      console.log('Android NFC reading - requires development build');
      
      const mockCardData: NFCCardData = {
        id: 'ANDROID_MOCK_CARD_001',
        type: 'MIFARE',
        readable: true,
        records: [
          {
            type: 'text',
            value: 'Mock NFC Card Data',
          },
        ],
      };

      return mockCardData;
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
      // 実際の実装ではexpo-nfcのfinishSessionを呼び出し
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