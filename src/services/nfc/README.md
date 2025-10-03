# iOS NFC読み取り機能

このドキュメントでは、iOSでのNFC読み取り機能の実装と使用方法について説明します。

## 概要

`NFCService`クラスは、iOS（およびAndroid）でのNFC読み取り機能を提供します。`react-native-nfc-manager`パッケージを使用してNFCタグの読み取りを行います。

## 主な機能

- NFCサポートの自動検出
- タイムアウト付きNFC読み取り
- NDEFレコードの解析（テキスト、URI、その他）
- セッション管理
- エラーハンドリング

## 使用方法

### 基本的な使用例

```typescript
import { NFCService } from '../services/nfc';

const nfcService = NFCService.getInstance();

// NFCサポートを確認
if (nfcService.isNFCSupported()) {
  try {
    // NFCカードを読み取り（30秒タイムアウト）
    const cardData = await nfcService.readNFCCard(30000);
    
    if (cardData) {
      console.log('Card ID:', cardData.id);
      console.log('Card Type:', cardData.type);
      console.log('Records:', cardData.records);
    }
  } catch (error) {
    console.error('NFC read error:', error);
  }
}
```

### React Componentでの使用例

```typescript
import React, { useState } from 'react';
import { NFCService, NFCCardData } from '../services/nfc';

const MyComponent = () => {
  const [cardData, setCardData] = useState<NFCCardData | null>(null);
  const nfcService = NFCService.getInstance();

  const handleReadNFC = async () => {
    try {
      const data = await nfcService.readNFCCard();
      setCardData(data);
    } catch (error) {
      console.error('NFC error:', error);
    }
  };

  return (
    // JSX...
  );
};
```

## API リファレンス

### NFCService

#### メソッド

- `getInstance()`: シングルトンインスタンスを取得
- `isNFCSupported()`: NFCサポートを確認
- `isNFCReading()`: 読み取り中かどうかを確認
- `readNFCCard(timeout?: number)`: NFCカードを読み取り
- `finishSession()`: NFCセッションを終了
- `formatCardId(rawId: string)`: カードIDをフォーマット
- `getPlatformInfo()`: プラットフォーム情報を取得
- `requiresDevelopmentBuild()`: 開発ビルドが必要かを確認

### NFCCardData インターフェース

```typescript
interface NFCCardData {
  id: string;           // カードID
  type: string;         // カードタイプ（MIFARE、ISO14443など）
  readable: boolean;    // 読み取り可能かどうか
  records?: Array<{     // NDEFレコード（オプション）
    type: string;       // レコードタイプ（text、uri、など）
    value: string;      // レコードの値
  }>;
}
```

## iOS設定要件

### 1. Info.plistの設定

```xml
<key>NFCReaderUsageDescription</key>
<string>NFCカードを読み取ってグループ情報を取得します</string>
```

### 2. 開発ビルド

iOSでNFC機能を使用するには、開発ビルド（development build）が必要です。Expo Goでは動作しません。

```bash
# 開発ビルドの作成
npm install react-native-nfc-manager
cd ios && pod install
expo run:ios
```

### 3. 対応デバイス

- iPhone 7以降
- iOS 13.0以降

## サポートされるNFCタイプ

- **NDEF（NFC Data Exchange Format）**
  - テキストレコード
  - URIレコード
  - スマートポスター
  - Androidアプリレコード

- **技術タイプ**
  - MIFARE Classic
  - MIFARE Ultralight
  - ISO14443 Type A/B
  - FeliCa

## エラーハンドリング

```typescript
try {
  const cardData = await nfcService.readNFCCard();
} catch (error) {
  if (error.message.includes('not supported')) {
    // NFCサポートなし
  } else if (error.message.includes('タイムアウト')) {
    // タイムアウト
  } else if (error.message.includes('実行中')) {
    // 既に読み取り中
  } else {
    // その他のエラー
  }
}
```

## テストコンポーネント

テスト用のコンポーネント `NFCTestComponent` が用意されています：

```typescript
import { NFCTestComponent } from '../components/nfc/NFCTestComponent';

// 使用例
<NFCTestComponent />
```

## 注意事項

1. **開発ビルドが必要**: iOSでは開発ビルドでのみ動作します
2. **権限の確認**: Info.plistに適切な権限設定が必要です
3. **デバイス制限**: iPhone 7以降、iOS 13.0以降が必要です
4. **セッション管理**: 読み取り後は適切にセッションを終了してください
5. **エラーハンドリング**: タイムアウトやサポートなしの場合を適切に処理してください

## トラブルシューティング

### よくある問題

1. **"NFC is not supported" エラー**
   - デバイスがNFCをサポートしているか確認
   - iOS 13.0以降であることを確認

2. **"react-native-nfc-manager module not found" エラー**
   - パッケージがインストールされているか確認
   - `cd ios && pod install`を実行してネイティブ依存関係をインストール
   - 開発ビルドを使用しているか確認

3. **読み取りが開始されない**
   - Info.plistの権限設定を確認
   - デバイスの設定でNFCが有効になっているか確認

4. **タイムアウトが頻発する**
   - NFCカードを正しい位置に置いているか確認
   - タイムアウト時間を調整

### デバッグ方法

```typescript
// プラットフォーム情報を確認
const info = nfcService.getPlatformInfo();
console.log('Platform info:', info);

// サポート状況を確認
console.log('NFC supported:', nfcService.isNFCSupported());
console.log('Development build required:', nfcService.requiresDevelopmentBuild());
```
