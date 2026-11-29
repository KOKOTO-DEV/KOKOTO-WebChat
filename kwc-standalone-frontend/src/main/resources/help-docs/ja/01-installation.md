# インストールと初回起動

[ドキュメントホーム](README.md)

## 使い方

- Minecraft loader/platform に合う build を導入し、サーバーを一度起動して KWC ファイルを生成します。
- `config.yml` を確認し、Standalone / map adapter を選んだ後、network/auth の準備ができたら `enabled: true` にします。
- Web ページを開いて KWC アカウントを link/login します。

### 詳しい使い方

### 概要

KOKOTO WebChat は Minecraft サーバーのチャットをブラウザーに接続するサーバー側 Web チャットです。5.4.0 は Bukkit/Paper/Spigot に加え、Fabric 1.18.2〜26.3、NeoForge 1.20.2〜26.3、Forge 1.18.2〜26.3 の exact-target build を提供します。

主な利用形態:

- BlueMap 内の埋め込みチャット
- BlueMap を使わない standalone チャット
- 埋め込みと standalone の同時運用
- ゲームと Web の双方向公開チャット
- 保存型 DM とグループチャット
- DiscordSRV 連携
- 複数 Minecraft サーバー間の公開チャットリレー

標準 HTTP ポートは `8899`、API prefix は `/api`、standalone の内部 path は `/` で、既定のリバースプロキシでは `/chat` として公開します。

### 必要環境

必須:

- 対応 platform: Bukkit/Paper/Spigot **1.18〜26.3**、Fabric exact-target **1.18.2〜26.3**、NeoForge exact-target **1.20.2〜26.3**、Forge exact-target **1.18.2〜26.3**
- 選択した Minecraft/server target が要求する Java。Bukkit artifact は Java 17 target です。Fabric/NeoForge/Forge exact-target build script は Minecraft target に応じて JDK 17/21/25 を選択し、26.x は Java 25 を使用します。
- Bukkit 系は `plugins/`、Fabric/NeoForge/Forge は `mods/` に platform JAR を配置できる管理権限

任意連携:

- BlueMap
- DiscordSRV
- ImageEmojis-Bero 1.9.x
- Caddy または Nginx

公開運用では `8899` を直接インターネットへ公開せず、`127.0.0.1:8899` に bind して HTTPS reverse proxy 経由で公開することを推奨します。

### インストールと初回有効化

1. Bukkit/Paper/Spigot は対応 JAR を `plugins/` に、Fabric/NeoForge/Forge は対応 platform JAR を `mods/` に配置します。
2. サーバーを一度起動します。
3. `<KWC data dir>/config.yml` を確認します。`<KWC data dir>` は Bukkit 系では `plugins/KOKOTO-WebChat`、Fabric/NeoForge/Forge では `config/KOKOTO-WebChat` です。
4. 新規設定は `enabled: false` です。
5. URL、保存方式、保持期間、認証、アップロード制限を確認します。
6. 必要な機能を設定し `enabled: true` にします。
7. 再起動または `/kchat reload` を実行します。

```yaml
config-version: "5.4.0"
release-version: "5.4.0"
enabled: false
```

無効時は Web サービス、チャット転送、cleanup task は開始されません。管理者の `/kchat reload` は使用できます。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `enabled`
- `update-check`
- `http`
- `frontend`
- `adapters`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- KWC Core が chat/auth/storage policy を担当し、platform module が Minecraft API を橋渡しし、adapter が共通 browser client を配布します。
- Standalone と各 map adapter は同じ API/state model を使います。

KWC はローダー/プラットフォーム層、ローダー非依存 core、生成 WebChat フロントエンド、任意のマップアダプター、Standalone を分離します。ブラウザーは HTTP API + SSE を使い、必要に応じて署名付き Relay でサーバー間連携します。

## トラブルシューティング

- 起動失敗: Java/MC/loader target、port conflict、config parse error を確認します。
- ページは開くが chat できない場合は API base URL、HTTPS/CORS、`/api/config` を確認します。

---

[ドキュメントホーム](README.md) · [公開チャット](02-public-chat.md) →

### 5.4.0 Web 専用ユーザー登録

Web 登録は**既定で無効**です。Minecraft を使わずに登録できるようにするには `auth.enabled: true`、`auth.password-login: true`、`auth.online-registration: true` を設定して `/kchat reload` を実行し、ログアウト状態のログイン画面で登録タブを開いてください。公開サーバーでは HTTPS を使用します。ID は英数字と `_` の 3～16 文字で、先頭に数字や `_` も使用可能です。重複は大文字と小文字を区別せずに判定されます。Web 専用ログイン名は `web:<username>` です。パスワード長は `auth.registration-password-min-length`（既定12、8～128）と `auth.registration-password-max-length`（既定128、最小値～256）で指定します。既存パスワードのログインには新しい長さ制限を適用しません。

Web ログインには通常 `web:<username>` が必要です。`auth.web-login-without-prefix: true`（既定は `false`）にすると、同名の Minecraft/ローカルアカウントが存在しない場合にユーザー名だけでログインできます。同名のアカウントがある場合、Web アカウントには `web:<username>` を使用してください。

Web 専用アカウントは Minecraft とは別のプロフィール UUID とアバターを持ちます。Minecraft に参加すると別のゲーム UUID アカウントが作成されます。**同じ名前でも自動連携されません**。双方向のアカウント連携や DM・グループ履歴の統合は 5.4.0 に含まれません。更新前に `accounts.yml` をバックアップしてください。

