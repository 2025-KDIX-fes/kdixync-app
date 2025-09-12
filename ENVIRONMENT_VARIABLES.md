# 環境変数設定ガイド

## 概要
KDIX fes Mobile Appでは、環境に応じた設定を管理するために環境変数を使用できます。

## 設定方法

### 1. 環境変数ファイルの作成
プロジェクトルートに `.env` ファイルを作成してください：

```bash
# .env ファイルの例

# ===========================================
# アプリケーション環境設定
# ===========================================
# 環境の指定 (development | production)
EXPO_PUBLIC_APP_ENV=development

# デバッグ設定
EXPO_PUBLIC_ENABLE_LOGGING=true
EXPO_PUBLIC_ENABLE_DEBUG_MODE=true

# ===========================================
# API設定
# ===========================================
# APIのベースURL
EXPO_PUBLIC_API_BASE_URL=http://localhost:8787/api/v1

# API Key (現在はJWT認証を使用しているため、スタッフアプリでは不要)
# EXPO_PUBLIC_API_KEY=your-api-key-here

# APIタイムアウト（ミリ秒）
EXPO_PUBLIC_API_TIMEOUT=10000

# 最大リトライ回数
EXPO_PUBLIC_MAX_RETRY_ATTEMPTS=3

# ===========================================
# Supabase設定
# ===========================================
# Supabase プロジェクトURL
EXPO_PUBLIC_SUPABASE_URL=https://xhbqfhpxtsrpcikukkyd.supabase.co

# Supabase 匿名キー
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key-here
```

## 環境別設定

### 開発環境 (development)
- ローカルAPIサーバー (`http://localhost:8787/api/v1`) を使用
- ログとデバッグモードが有効
- より長いタイムアウト値

### 本番環境 (production)
- 本番APIサーバー (`https://api.example.com/api/v1`) を使用
- ログとデバッグモードが無効
- 最適化されたタイムアウト値

## デフォルト値
環境変数が設定されていない場合は、`src/constants/config.ts` で定義されているデフォルト値が使用されます。

## 重要な注意事項

### Expoの環境変数ルール
- 環境変数名の先頭に `EXPO_PUBLIC_` を付ける必要があります
- この接頭辞がない環境変数はビルド時に除外されます

### セキュリティについて
- モバイルアプリでは環境変数がクライアントサイドで見えるため、機密情報の取り扱いには注意が必要です
- API Keyなどの機密情報は適切に管理してください
- 現在のスタッフアプリではJWT認証を使用しており、API Keyは不要です

## 環境変数の確認
アプリ起動時にコンソールで現在の環境変数設定を確認できます。`src/constants/config.ts` の `logEnvironmentVariables()` 関数が自動的に実行されます。

## トラブルシューティング
1. 環境変数が反映されない場合は、アプリを完全に再起動してください
2. `EXPO_PUBLIC_` 接頭辞が正しく付いているか確認してください
3. `.env` ファイルがプロジェクトルートに配置されているか確認してください

