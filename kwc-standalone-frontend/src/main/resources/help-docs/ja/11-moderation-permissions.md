# モデレーションと権限

> **機能の場所:** 管理 → コンテンツフィルター

[ドキュメントホーム](README.md)

## 使い方

- Admin/profile 管理から user を管理します。
- chat/upload restriction、role change、message/event moderation、filter、account/session が主な操作です。
- moderator capability は個別付与できます。

### 詳しい使い方

### Web コンソールコマンドパネル

```yaml
commands:
  enabled: false
  allow-all: false
  min-role: "ADMIN"
  show-button: true
  run-from-chat-input: false
  show-when-input-starts-with-slash: true
  require-confirm: true
  max-length: 0
  broadcast-result-to-web-chat: false
```

`broadcast-result-to-web-chat: true` の場合、Web コマンド実行通知を公開 Web チャットとオンラインのゲームプレイヤーへ同時に表示します。既存のコンソール/監査ログはそのまま維持し、ゲーム表示のための追加ログは出しません。

`allow-all: true` は Web アカウントから任意のコンソールコマンド実行を許可するため非常に危険です。HTTPS、IP 制限、強力なパスワード、preset 制限を使用してください。

```yaml
commands:
  presets:
    - id: "day"
      label: "昼に変更"
      description: "現在のワールド時刻を昼に設定します。"
      command: "time set day"
      confirm: true
```

### 管理者・モデレーター機能

```yaml
moderation:
  enabled: true
  allow-web-admin-panel: true
  allow-moderator-message-delete: true
  allow-moderator-guest-mute: true
  default-mute-minutes: 60
```

上記 5 個の `moderation.*` ポリシーキーは **config.yml 専用設定**です。Web Admin の設定画面には編集項目として意図的に公開されません。変更する場合は `config.yml` を編集して KWC を reload してください。これらは Web moderation 機能の可用性と moderator の操作範囲を制御します。

機能:

- message delete と public pin/delete action 表示
- pin 管理
- guest/IP mute
- user ごとの chat/upload 制限と custom profile image 削除
- moderator ごとの委任 capability checkbox
- session revoke
- emoji 管理
- upload/storage usage
- private chat metadata
- コンソールコマンドパネル

### 28.1 非公開チャットメタデータのスーパー管理者

```yaml
private-chat-super-admins:
  - "ExactMinecraftName"
  - "00000000-0000-0000-0000-000000000000"
```

メタデータビューでは DM/group の title・participant、message count、概算 storage usage、retention state、lock/exclusion と残りの metadata 管理機能を確認できます。旧 cleanup-preview counter workflow は 5.3.3 には含まれません。

`direct-message.admin-audit.enabled` は default-off の read-only DM 本文監査スイッチです。`private-chat-super-admins` に明示した account だけが利用でき、監査 view では送信、Reply、削除、既読更新はできません。各 page read は `admin.dm-audit-read` として記録されます。`group-chat.admin-audit.enabled` は独立した read-only group 本文監査スイッチです。

### 28.2 監査ログ

```yaml
audit:
  enabled: true
  directory: "audit"
```

管理操作は既定で `<KWC data dir>/audit` 配下の日付別ファイルへ追記されます。監査ログ自体は Web UI には表示されません。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `admin`
- `moderation`
- `content-filter`
- `commands`
- `audit`
- `private-chat-super-admins`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- final authorization は server-side で、UI 表示は authority ではありません。
- KWC global role と group room role は別です。

管理操作は常にサーバー側で再認可します。UI 非表示はセキュリティ境界ではありません。グローバル役割、ルーム役割、委任権限、監査は別概念です。

## トラブルシューティング

- button は見えるが denied の場合は capability と target protection を確認します。
- frontend DOM だけで permission を判断しないでください。


## Web設定画面 (5.4.0)

**管理 → 設定**でピン留め件数表示(`MESSAGE/TITLE/BOTH/NONE`)、DM/グループ保存期間のバッジ、確認ダイアログ、画像・YouTube・外部メディアのプレビュー、絵文字サイズ、クリップボード画像、検索、Web登録、サーバー通知を変更できます。設定は検証されて`config.yml`に保存され、Webクライアントに更新が通知されます。**ピン留め件数表示は管理者専用**です。

DM／グループの保存期間バッジ、メッセージ削除・グループ退出の確認、画像プレビュー、絵文字サイズは、**管理者 → 設定**でサーバー全体に適用します。これらのアカウント別設定は提供せず、以前保存した個人の値も適用しません。個人のテーマ・フォント・通知設定は引き続き使用できます。

---

← [イベント](10-events.md) · [ドキュメントホーム](README.md) · [Standalone・アダプター・PiP](12-standalone-adapters.md) →
