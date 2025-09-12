# 設計書

## 概要

イベントゲーム統括APIは、5種類のゲームを管理し、来場者データの追跡、リアルタイム監視、外部システム連携を提供するRESTful APIシステムです。高可用性とリアルタイム性を重視し、Grafana・Sentry連携によるオブザーバビリティを実現します。

## アーキテクチャ

### システム全体構成

```mermaid
graph TB
    subgraph "クライアント層"
        DASHBOARD[統合ダッシュボード]
        MOBILE[スタッフモバイルアプリ]
        ENTRANCE_RECEPTION[建物入り口受付アプリ]
        VENUE_RECEPTION[ゲーム会場受付アプリ]
        CHECKOUT[カード回収・退場処理ソフト]
        WAITING_WEB[ウェイティングWebページ]
        WAITING_DISPLAY[待機列表示画面]
        GAME_DIGITAL[デジタルゲーム端末×6]
        GAME_ANALOG[アナログゲーム記録ソフト]
    end
    
    subgraph "Cloudflare Edge"
        WORKERS[Cloudflare Workers]
        AUTH[CF Access/認証]
    end
    
    subgraph "Supabase Backend"
        SUPABASE_DB[(Supabase PostgreSQL)]
        SUPABASE_AUTH[Supabase Auth]
        SUPABASE_RT[リアルタイム機能]
    end
    
    subgraph "監視・可視化"
        GRAFANA[Grafana]
        SENTRY[Sentry]
        PROMETHEUS[Prometheus]
    end
    
    DASHBOARD --> WORKERS
    MOBILE --> WORKERS
    ENTRANCE_RECEPTION --> WORKERS
    VENUE_RECEPTION --> WORKERS
    CHECKOUT --> WORKERS
    WAITING_WEB --> WORKERS
    WAITING_DISPLAY --> WORKERS
    GAME_DIGITAL --> WORKERS
    GAME_ANALOG --> WORKERS
    
    WORKERS --> SUPABASE_AUTH
    WORKERS --> SUPABASE_DB
    WORKERS --> SUPABASE_RT
    WORKERS --> SENTRY
    
    WORKERS --> GRAFANA
    SUPABASE_DB --> GRAFANA
```

### 技術スタック

- **API Framework**: Cloudflare Workers + Hono.js
- **データベース**: Supabase（PostgreSQL + リアルタイム機能）
- **認証**: Supabase Auth + JWT + API Key
- **監視**: Sentry（エラー監視）+ Cloudflare Analytics + Grafana（可視化）
- **デプロイ**: Cloudflare Workers（サーバーレス）

## コンポーネントと インターフェース

### 1. Cloudflare Workers層

**役割**: サーバーレスAPI実行、エッジでの高速レスポンス、自動スケーリング

**主要機能**:
- Supabase認証トークン検証
- Cloudflare Rate Limiting（1分間100リクエスト/IP）
- 自動CORS設定
- Cloudflare Analytics統合
- エッジキャッシング

### 2. 来場グループ管理サービス

**エンドポイント**:
```
POST   /api/v1/groups                # グループ登録 (建物入り口受付)
GET    /api/v1/groups/{id}           # グループ情報取得 (全クライアント)
PUT    /api/v1/groups/{id}           # グループ情報更新 (受付・モバイル・ダッシュボード)
GET    /api/v1/groups                # グループ一覧取得 (モバイル・ダッシュボード)
DELETE /api/v1/groups/{id}           # グループ削除 (ダッシュボードのみ)
GET    /api/v1/groups/nfc/{nfc_card_idm}   # NFCカードからグループ取得 (ゲーム端末)
POST   /api/v1/groups/{id}/assign-card     # NFCカード紐付け (ゲーム会場受付)
```

**データ形式**:
```json
{
  "group_id": "string",
  "nfc_card_idm": "string",
  "group_name": "string",
  "member_count": "number",
  "queue_number": "number",
  "status": "string",
  "registered_at": "datetime",
  "updated_at": "datetime"
}
```

### 3. ゲームスコア管理サービス

**エンドポイント**:
```
POST   /api/v1/games/{gameType}/scores    # スコア記録 (ゲーム端末・記録ソフト)
GET    /api/v1/games/{gameType}/scores    # スコア一覧取得 (全クライアント)
GET    /api/v1/games/{gameType}/ranking   # ランキング取得 (全クライアント)
GET    /api/v1/groups/{id}/scores         # グループ別スコア取得 (全クライアント)
PUT    /api/v1/games/{gameType}/scores/{id} # スコア修正 (ダッシュボードのみ)
```

**ゲーム種別**: `CodeHunter`, `BugSweeper`, `ClassroomFinder`, `DataHunting`, `NazotokiRush`

**ゲーム実装タイプ**:
- **デジタルゲーム**: 据え置き端末から自動スコア送信
  - `CodeHunter`: コードハンティングゲーム
  - `BugSweeper`: バグ発見ゲーム  
  - `ClassroomFinder`: 教室探索ゲーム
- **アナログゲーム**: スタッフがPCの専用ソフトから手動記録
  - `DataHunting`: データハンティングゲーム
  - `NazotokiRush`: 謎解きラッシュゲーム

**データ形式**:
```json
{
  "id": "string",
  "groupId": "string",
  "gameType": "string",
  "score": "number",
  "playedAt": "datetime",
  "metadata": "object"
}
```

### 4. 行動追跡サービス

**エンドポイント**:
```
POST   /api/v1/groups/{id}/actions        # 行動記録
GET    /api/v1/groups/{id}/progress       # 進捗取得
GET    /api/v1/analytics/realtime         # リアルタイム統計
```

**行動種別**: `game_start`, `game_complete`, `check_in`, `check_out`, `card_return`

### 5. ウェイティングシステム

**エンドポイント**:
```
POST   /api/v1/queue/prefix               # 日程prefix設定 (建物入り口受付)
GET    /api/v1/queue/status               # 現在の呼び出し状況 (全クライアント)
PUT    /api/v1/queue/call-next            # 次の番号を呼び出し (手動制御)
GET    /api/v1/groups/{id}/wait-info      # 待ち情報取得 (ユーザー向けWeb)
PUT    /api/v1/venue/capacity             # MAX人数設定 (管理者)
GET    /api/v1/venue/occupancy            # 現在の人数状況 (スタッフ画面)
POST   /api/v1/venue/enter                # 入場処理 (ゲーム会場受付)
POST   /api/v1/venue/exit                 # 退場処理 (退場処理ソフト)
PUT    /api/v1/venue/auto-call            # 自動呼び出しON/OFF (スタッフ制御)
PUT    /api/v1/venue/emergency-stop       # 緊急停止/解除 (スタッフ制御)
POST   /api/v1/queue/manual-call          # 手動呼び出し (スタッフ制御)
GET    /api/v1/venue/control-status       # 制御状態取得 (スタッフ画面)
```

### 6. システム監視サービス

**エンドポイント**:
```
GET    /api/v1/health                     # ヘルスチェック
GET    /api/v1/health/games               # ゲームシステム死活確認
GET    /api/v1/metrics                    # Prometheusメトリクス
```

## データモデル

### Supabaseテーブル設計

### 来場グループテーブル (visitor_groups)
```sql
CREATE TABLE visitor_groups (
    group_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nfc_card_idm VARCHAR(50) UNIQUE,
    group_name VARCHAR(100) NOT NULL,
    member_count INTEGER NOT NULL CHECK (member_count > 0),
    queue_number INTEGER GENERATED ALWAYS AS IDENTITY,
    status VARCHAR(20) DEFAULT 'registered' CHECK (status IN ('registered', 'waiting', 'called', 'entered', 'completed')),
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Supabase RLS (Row Level Security) 設定
ALTER TABLE visitor_groups ENABLE ROW LEVEL SECURITY;

-- NFCカードIDM用インデックス（NULLを許可）
CREATE UNIQUE INDEX idx_visitor_groups_nfc_card ON visitor_groups(nfc_card_idm) WHERE nfc_card_idm IS NOT NULL;
-- 呼び出し番号用インデックス
CREATE UNIQUE INDEX idx_visitor_groups_queue_number ON visitor_groups(queue_number);
```

### ゲームスコアテーブル (game_scores)
```sql
CREATE TABLE game_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES visitor_groups(group_id) ON DELETE CASCADE,
    game_type VARCHAR(20) NOT NULL CHECK (game_type IN ('CodeHunter', 'BugSweeper', 'ClassroomFinder', 'DataHunting', 'NazotokiRush')),
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 4),
    played_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    UNIQUE(group_id, game_type)
);

ALTER TABLE game_scores ENABLE ROW LEVEL SECURITY;
```

### グループ行動ログテーブル (group_actions)
```sql
CREATE TABLE group_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES visitor_groups(group_id) ON DELETE CASCADE,
    action_type VARCHAR(50) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    details JSONB DEFAULT '{}'
);

ALTER TABLE group_actions ENABLE ROW LEVEL SECURITY;
```

### Supabase リアルタイム設定
```sql
-- リアルタイム更新を有効化
ALTER PUBLICATION supabase_realtime ADD TABLE group_actions;
ALTER PUBLICATION supabase_realtime ADD TABLE game_scores;
ALTER PUBLICATION supabase_realtime ADD TABLE visitor_groups;
```

### ウェイティングシステム関連テーブル

#### 呼び出し状態管理テーブル (queue_status)
```sql
CREATE TABLE queue_status (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    current_calling_number INTEGER NOT NULL,
    daily_prefix INTEGER NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### キャパシティ管理テーブル (venue_capacity)
```sql
CREATE TABLE venue_capacity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    max_capacity INTEGER NOT NULL,
    current_occupancy INTEGER DEFAULT 0,
    auto_call_enabled BOOLEAN DEFAULT true,
    manual_override BOOLEAN DEFAULT false,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 入退場ログテーブル (occupancy_log)
```sql
CREATE TABLE occupancy_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id UUID REFERENCES visitor_groups(group_id),
    action_type VARCHAR(20) NOT NULL CHECK (action_type IN ('enter', 'exit')),
    member_count INTEGER NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 体験時間記録テーブル (experience_duration)
```sql
CREATE TABLE experience_duration (
    group_id UUID REFERENCES visitor_groups(group_id),
    entered_at TIMESTAMP WITH TIME ZONE,
    exited_at TIMESTAMP WITH TIME ZONE,
    duration_minutes INTEGER GENERATED ALWAYS AS (EXTRACT(EPOCH FROM (exited_at - entered_at))/60) STORED
);
```

### インデックス設計
```sql
CREATE INDEX idx_game_scores_game_type_score ON game_scores(game_type, score DESC);
CREATE INDEX idx_group_actions_group_timestamp ON group_actions(group_id, timestamp DESC);
CREATE INDEX idx_group_actions_timestamp ON group_actions(timestamp DESC);
CREATE INDEX idx_visitor_groups_name ON visitor_groups(group_name);
CREATE INDEX idx_visitor_groups_status ON visitor_groups(status);
CREATE INDEX idx_occupancy_log_timestamp ON occupancy_log(timestamp DESC);
```

## エラーハンドリング

### エラーレスポンス形式
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "email",
      "reason": "Invalid email format"
    },
    "timestamp": "2024-01-01T12:00:00Z",
    "requestId": "req_123456"
  }
}
```

### エラー種別
- `VALIDATION_ERROR` (400): 入力データ検証エラー
- `UNAUTHORIZED` (401): 認証エラー
- `FORBIDDEN` (403): 権限エラー
- `NOT_FOUND` (404): リソース未発見
- `RATE_LIMIT_EXCEEDED` (429): レート制限超過
- `INTERNAL_ERROR` (500): 内部サーバーエラー

### Sentry連携
- 500番台エラーは自動的にSentryに送信
- ユーザーコンテキスト（visitor_id等）を含める
- パフォーマンス監視でスロークエリを検出

## テスト戦略

### 1. 単体テスト
- 各サービスクラスのビジネスロジック
- データバリデーション
- エラーハンドリング
- カバレッジ目標: 80%以上

### 2. 統合テスト
- API エンドポイントのE2Eテスト
- データベース操作の整合性
- 外部サービス連携（モック使用）

### 3. パフォーマンステスト
- 同時接続数: 1000ユーザー
- レスポンス時間: 95%ile < 200ms
- スループット: 1000 req/sec

### 4. 監視・アラート設定
- エラー率 > 5%でアラート
- レスポンス時間 > 500msでアラート
- データベース接続プール枯渇でアラート

## セキュリティ

### 認証・認可

#### 認証アーキテクチャ
- **ハイブリッド認証方式**: システム端末はAPIキー、スタッフ用途はSupabase Auth (JWT)
- **データベース管理型APIキー**: セキュアなAPIキー管理とハッシュ化保存
- **Supabase RLS**: データレベルでのアクセス制御（バックアップセキュリティ）

#### 新しいAPIキー設計

**APIキー形式**:
```
kdxf_k7m9x2q8w5e1r4t6y3u8i9o0  # プレフィックス + 24文字ランダム文字列
```

**認証方式の使い分け**:

| クライアントタイプ | 認証方式 | 理由 |
|------------------|----------|------|
| **ゲーム端末** | APIキー | 永続的、メンテナンスフリー、シンプル |
| **受付システム** | APIキー | 共有端末、永続的アクセス |
| **待機表示** | APIキー | 読み取り専用、シンプル |
| **スタッフモバイル** | Supabase Auth (JWT) | ユーザー識別、ログイン/ログアウト |
| **管理ダッシュボード** | Supabase Auth (JWT) | 細かい権限制御、監査ログ |

#### データベース管理型APIキーシステム

**APIキー管理テーブル**:
```sql
CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key_id TEXT NOT NULL UNIQUE,        -- kdxf_xxx
  key_hash TEXT NOT NULL UNIQUE,      -- SHA256ハッシュ
  name TEXT NOT NULL,                 -- 人間が読める名前
  client_type TEXT NOT NULL,          -- クライアントタイプ
  description TEXT,                   -- 説明
  active BOOLEAN DEFAULT true,        -- 有効/無効
  expires_at TIMESTAMPTZ,             -- 有効期限（手動設定）
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ,           -- 最終使用日時
  usage_count INTEGER DEFAULT 0,     -- 使用回数
  created_by UUID REFERENCES auth.users(id),
  
  CONSTRAINT valid_client_type CHECK (
    client_type IN (
      'GAME_CLIENT', 'STAFF_RECORD', 'MOBILE_APP',
      'ENTRANCE_RECEPTION', 'VENUE_RECEPTION', 'CHECKOUT',
      'WAITING_DISPLAY', 'DASHBOARD_ADMIN'
    )
  )
);

-- スタッフプロファイル（JWT認証用）
CREATE TABLE staff_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  staff_id TEXT UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL, -- 'staff', 'admin', 'manager'
  department TEXT,
  permissions JSONB,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### セキュリティ強化機能

**APIキー管理**:
- ハッシュ化保存（SHA256）
- 使用状況追跡（最終使用日時、使用回数）
- 手動有効期限設定
- 管理画面での生成・無効化

**JWT認証**:
- Supabase Authによるユーザー管理
- ロールベース権限制御
- セッション管理
- 自動トークン更新

#### 権限マトリックス

**APIキー認証（システム用）**:
| クライアント種別 | 権限 |
|-----------------|------|
| GAME_CLIENT | `groups:read`, `scores:create`, `scores:update`, `scores:read` |
| ENTRANCE_RECEPTION | `groups:create`, `groups:update`, `queue:all`, `venue:all` |
| VENUE_RECEPTION | `groups:assign_card`, `queue:enter`, `venue:enter` |
| CHECKOUT | `groups:read`, `groups:update`, `scores:read`, `queue:exit`, `venue:exit` |
| WAITING_DISPLAY | `queue:read`, `venue:read` |

**JWT認証（スタッフ用）**:
| ロール | 権限 |
|--------|------|
| staff | `groups:read`, `groups:update`, `scores:read`, `queue:read`, `venue:read` |
| manager | `groups:all`, `scores:read`, `queue:all`, `venue:all`, `analytics:read` |
| admin | `*` (全権限) |

#### 認証フロー

**APIキー認証フロー**:
```
1. リクエストヘッダー: X-API-Key: kdxf_xxx
2. プレフィックス検証（kdxf_）
3. SHA256ハッシュ化
4. データベース検索・検証
5. 権限マトリックス適用
6. 使用状況更新
```

**JWT認証フロー**:
```
1. リクエストヘッダー: Authorization: Bearer <jwt_token>
2. Supabase Auth検証
3. ユーザープロファイル取得
4. ロールベース権限適用
5. セッション管理
```

### データ保護
- 個人情報の暗号化保存
- SQLインジェクション対策（パラメータ化クエリ）
- XSS対策（入力サニタイゼーション）
- HTTPS強制

### 監査ログ
- 全API呼び出しのログ記録
- データ変更操作の履歴保持
- 異常アクセスパターンの検出
## C
loudflare Workers 固有の考慮事項

### 環境変数管理
```javascript
// wrangler.toml での設定例
[env.production.vars]
SUPABASE_URL = "https://your-project.supabase.co"
SUPABASE_ANON_KEY = "your-anon-key"
SUPABASE_SERVICE_ROLE_KEY = "your-service-role-key"
SENTRY_DSN = "your-sentry-dsn"
```

### Workers制限への対応
- 実行時間制限: 30秒（CPU時間10ms）
- メモリ制限: 128MB
- 同期処理の最適化
- バッチ処理の分割実装

### エッジキャッシング戦略
- 静的データ（ゲーム設定等）: 1時間キャッシュ
- ランキングデータ: 5分キャッシュ
- リアルタイムデータ: キャッシュなし

### Supabase連携最適化
- 接続プーリング活用
- バッチクエリによるRTT削減
- Supabase Edge Functions との役割分担
## 
クライアントアプリケーション仕様

### 1. 統合ダッシュボード
- **用途**: イベント全体の監視・管理
- **機能**: 全データの参照・編集、リアルタイム統計、システム監視
- **技術**: React/Vue.js + Grafana埋め込み
- **認証**: `dashboard-admin` API Key

### 2. スタッフクライアント
- **用途**: 現場スタッフの業務支援
- **機能**: グループ検索、進捗確認、簡易統計表示
- **技術**: Expo (React Native)
- **認証**: `mobile-app-{staff_id}` API Key

### 3. 建物入り口受付アプリ
- **用途**: 来場グループの事前登録・呼び出し番号発行
- **機能**: グループ名・人数入力、呼び出し番号発行、待機列制御、キャパシティ管理
- **技術**: Web アプリ（タブレット想定）
- **認証**: `entrance-reception-{location}` API Key

### 4. ゲーム会場受付アプリ
- **用途**: NFCカード配布・紐付け・入場処理
- **機能**: QRコード読み取り、NFCカード紐付け、入場処理
- **技術**: Web アプリ（タブレット想定）
- **認証**: `venue-reception-{location}` API Key

### 5. ウェイティングWebページ
- **用途**: ユーザー向け待機列確認
- **機能**: 自分の番号表示、現在呼び出し中番号表示、推定待ち時間表示、グループIDのQRコード表示
- **技術**: シンプルなWebページ（更新ボタン方式）
- **認証**: なし（パブリックアクセス）

### 6. 待機列表示画面
- **用途**: 建物入り口での待機列状況表示
- **機能**: 現在呼び出し中番号の自動表示、待機人数表示
- **技術**: Web アプリ（大型ディスプレイ想定）
- **認証**: `waiting-display-{location}` API Key

### 7. デジタルゲーム端末
- **用途**: 据え置きゲームの実行・スコア送信
- **機能**: NFCカード読み取り、ゲーム実行、自動スコア記録、グループ認証
- **技術**: Unity/Web ゲーム + NFC Reader + API連携
- **認証**: `game-client-{location}-{game_type}` API Key

### 8. アナログゲーム記録ソフト
- **用途**: スタッフによる手動スコア記録
- **機能**: NFCカード読み取り、グループ検索、スコア入力、記録送信
- **技術**: Electron / Web アプリ + NFC Reader
- **認証**: `staff-record-{staff_id}` API Key

### 6. カード回収・退場処理ソフト
- **用途**: イベント終了時のカード回収と退場処理
- **機能**: NFCカード読み取り、グループスコア表示、退場処理、カード回収記録
- **技術**: Electron / Web アプリ + NFC Reader
- **認証**: `checkout-{location}` API Key

## NFCカード連携設計
### NFCカード運用フロー

1. **受付時**:
   - グループ情報登録（グループ名、人数）
   - NFCカードID生成・紐付け
   - カード物理配布

2. **ゲーム時**:
   - NFCカードをリーダーにタッチ
   - API経由でグループ情報取得
   - ゲーム実行・スコア記録

3. **管理時**:
   - KDIXync appでNFCカード読み取り
   - グループ進捗・情報確認

### NFCカード仕様
- **カードタイプ**: MIFARE Classic / NTAG213
- **データ構造**: 
  ```
  カードIDM: 8-16桁の英数字
  例: "NFC001234", "A1B2C3D4"
  ```
- **読み取り距離**: 3-5cm
- **耐久性**: イベント期間中の繰り返し使用に対応

### 運用パターン例

**パターン1: 個人参加（男子高校生5人グループ）**
```
グループ1: member_count=1, nfc_card_idm="NFC001"
グループ2: member_count=1, nfc_card_idm="NFC002"  
グループ3: member_count=1, nfc_card_idm="NFC003"
グループ4: member_count=1, nfc_card_idm="NFC004"
グループ5: member_count=1, nfc_card_idm="NFC005"
→ 5枚のカード配布
```

**パターン2: 家族参加（夫婦+赤ちゃん）**
```
グループ1: member_count=3, nfc_card_idm="NFC006"
→ 1枚のカード配布
```

## カード回収・退場処理フロー

### 退場処理API

**エンドポイント**:
```
POST   /api/v1/groups/{id}/checkout        # 退場処理実行
GET    /api/v1/groups/{id}/summary         # グループ成績サマリー取得
GET    /api/v1/groups/nfc/{nfc_card_idm}/summary  # NFCカードから成績サマリー取得
```

### 退場処理機能

1. **NFCカード読み取り**:
   - カードIDMからグループ情報取得
   - グループの全ゲーム参加状況確認

2. **スコア表示**:
   - 各ゲームのスコア表示
   - 総合ランキング表示
   - 参加ゲーム数・完了率表示

3. **退場処理**:
   - `card_return` アクション記録
   - グループステータス更新
   - カード回収記録

### スコアサマリー形式
```json
{
  "group_id": "string",
  "group_name": "string", 
  "member_count": "number",
  "total_games_played": "number",
  "completion_rate": "number",
  "scores": [
    {
      "game_type": "CodeHunter",
      "score": 3,
      "rank": 12,
      "played_at": "datetime"
    }
  ],
  "overall_rank": "number",
  "checkout_at": "datetime"
}

```## ゲーム詳細仕様

### デジタルゲーム（据え置き端末）

#### 1. CodeHunter
- **概要**: コードハンティングゲーム
- **端末数**: 2台（CodeHunter-01, CodeHunter-02）
- **端末**: デジタル端末 + NFC Reader
- **スコア送信**: 自動（ゲーム終了時）
- **API Key**: `game-client-CodeHunter-01`, `game-client-CodeHunter-02`

#### 2. BugSweeper  
- **概要**: バグ発見ゲーム
- **端末数**: 2台（BugSweeper-01, BugSweeper-02）
- **端末**: デジタル端末 + NFC Reader
- **スコア送信**: 自動（ゲーム終了時）
- **API Key**: `game-client-BugSweeper-01`, `game-client-BugSweeper-02`

#### 3. ClassroomFinder
- **概要**: 教室探索ゲーム
- **端末数**: 2台（ClassroomFinder-01, ClassroomFinder-02）
- **端末**: デジタル端末 + NFC Reader
- **スコア送信**: 自動（ゲーム終了時）
- **API Key**: `game-client-ClassroomFinder-01`, `game-client-ClassroomFinder-02`

### アナログゲーム（スタッフ記録）

#### 4. DataHunting
- **概要**: データハンティングゲーム
- **記録方法**: スタッフがPCで手動入力
- **記録ソフト**: Electron アプリ + NFC Reader
- **API Key**: `staff-record-{staff_id}`

#### 5. NazotokiRush
- **概要**: 謎解きラッシュゲーム  
- **記録方法**: スタッフがPCで手動入力
- **記録ソフト**: Electron アプリ + NFC Reader
- **API Key**: `staff-record-{staff_id}`## ゲーム
端末構成

### デジタルゲーム端末一覧
```
CodeHunter-01    : game-client-CodeHunter-01
CodeHunter-02    : game-client-CodeHunter-02
BugSweeper-01    : game-client-BugSweeper-01  
BugSweeper-02    : game-client-BugSweeper-02
ClassroomFinder-01 : game-client-ClassroomFinder-01
ClassroomFinder-02 : game-client-ClassroomFinder-02
```

### アナログゲーム記録端末
```
DataHunting記録PC   : staff-record-{staff_id}
NazotokiRush記録PC  : staff-record-{staff_id}
```

### 運用上の考慮事項
- 各デジタルゲームは2台並列稼働で待ち時間短縮
- 同一ゲームの複数端末でも個別のAPI Key管理
- 端末障害時の冗長性確保
- ゲーム別の負荷分散## スコ
アシステム仕様

### スコア評価基準
```
0: 未参加/未完了 (デフォルト)
1: 参加したが低成績
2: 普通の成績  
3: 良い成績
4: 優秀な成績
```

### スコア管理
- **範囲**: 0-4の整数値
- **デフォルト**: 0（未参加状態）
- **更新**: ゲーム完了時に1-4の値で更新
- **制約**: データベースレベルでCHECK制約により0-4の範囲を保証

### ランキング計算
- **個別ランキング**: ゲーム種別ごとのスコア順位
- **総合ランキング**: 全ゲームスコアの合計値順位
- **最大総合スコア**: 20点（5ゲーム × 4点）
- **参加率**: 完了ゲーム数 / 総ゲーム数（5）
- **平均点**: 4種類のゲームのスコア平均

### スコア表示例
```json
{
  "group_summary": {
    "CodeHunter": 3,
    "BugSweeper": 4, 
    "ClassroomFinder": 2,
    "DataHunting": 0,
    "NazotokiRush": 1
  },
  "total_score": 10,
  "max_possible": 20,
  "completion_rate": 0.8,
  "overall_rank": 15
}
```#
# ウェイティングシステム詳細仕様

### 受付フロー

#### 1. 建物入り口受付
1. **グループ登録**: グループ名・人数入力
2. **呼び出し番号発行**: `{日程prefix}{連番}` 形式（例: 101, 102...）
3. **QRコード発行**: グループIDを含むQRコード生成・印刷
4. **待機開始**: ステータスを `waiting` に更新

#### 2. ゲーム会場受付  
1. **QRコード読み取り**: グループ確認
2. **NFCカード配布**: カードIDMをグループに紐付け
3. **入場処理**: ステータスを `entered` に更新、人数カウント加算

#### 3. 退場処理
1. **NFCカード回収**: カード返却処理
2. **退場処理**: ステータスを `completed` に更新、人数カウント減算
3. **自動呼び出し**: 空きができた場合、次のグループを自動呼び出し

### 呼び出し番号システム

#### 番号生成ルール
- **形式**: `{daily_prefix}{sequential_number}`
- **例**: prefix=10 → 101, 102, 103...
- **管理**: 建物入り口受付でprefix設定可能
- **連番**: PostgreSQLのIDENTITY列で自動生成

#### 呼び出し制御
```
自動呼び出し条件:
1. auto_call_enabled = true
2. manual_override = false  
3. current_occupancy < max_capacity
4. 待機列にグループが存在

手動制御:
- 自動呼び出しON/OFF切り替え
- 緊急停止（全呼び出し停止）
- 手動で次の番号を呼び出し
```

### キャパシティ管理システム

#### 人数管理
- **MAX人数**: 管理者が設定可能
- **現在人数**: 入場グループの `member_count` 合計
- **計算式**: `current_occupancy = SUM(member_count) WHERE status = 'entered'`

#### 自動制御ロジック
```javascript
// 退場処理時の自動呼び出し
function handleExit(groupId) {
  // 1. 人数減算
  updateOccupancy(-group.member_count);
  
  // 2. 自動呼び出しチェック
  if (autoCallEnabled && !manualOverride) {
    const availableCapacity = maxCapacity - currentOccupancy;
    const nextGroup = getNextWaitingGroup();
    
    if (availableCapacity > 0 && nextGroup && nextGroup.member_count <= availableCapacity) {
      callNextGroup(nextGroup.queue_number);
    }
  }
}
```

### 待ち時間推定

#### 計算方式
```sql
-- 過去の平均体験時間を計算
SELECT AVG(duration_minutes) as avg_duration 
FROM experience_duration 
WHERE entered_at >= NOW() - INTERVAL '2 hours';

-- 待ち時間推定
estimated_wait = (queue_position - 1) * avg_duration_per_group
```

#### 表示データ
```json
{
  "your_number": 105,
  "current_calling": 103,
  "queue_position": 2,
  "estimated_wait_minutes": 15,
  "group_qr_code": "data:image/png;base64,..."
}
```

### ユーザー向けWebページ仕様

#### 表示内容
- **あなたの番号**: 105番
- **現在呼び出し中**: 103番  
- **あと何組**: 2組
- **推定待ち時間**: 約15分
- **グループQRコード**: 会場受付で使用
- **更新ボタン**: 手動リフレッシュ

#### 技術仕様
- **フレームワーク**: バニラHTML/CSS/JavaScript
- **レスポンシブ**: モバイル対応
- **アクセス**: QRコードまたはURL直接
- **更新方式**: 手動更新（リアルタイム更新なし）

### スタッフ制御画面仕様

#### 建物入り口受付画面
- **現在人数表示**: 25人 / 50人
- **呼び出し制御**: 自動/手動切り替え
- **緊急停止**: 全呼び出し一時停止
- **手動呼び出し**: 次の番号を強制呼び出し
- **prefix設定**: 日程別番号prefix変更

#### 待機列表示画面（大型ディスプレイ）
- **現在呼び出し中**: 103番
- **待機人数**: 12組
- **自動更新**: 30秒間隔
- **大きな文字**: 遠くからでも見やすい表示