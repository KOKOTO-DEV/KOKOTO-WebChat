# 検索・返信・ピン

> **機能の場所:** 会話ヘッダー → 検索 / ピン留め

[ドキュメントホーム](README.md)

## 使い方

- 公開/DM/group の保持メッセージを検索します。
- 返信は target reference/preview を保持します。公開/group に pin panel があり DM にはありません。
- 過去履歴では最新へ移動を使えます。

### 詳しい使い方

### 履歴と検索

推奨は SQLite です。

```yaml
chat:
  history-storage: "sqlite"
  history-sqlite-file: "history.db"
  history-retention-days: 5
  history-size: 0
  history-page-size: 80
```

- `sqlite`: 長期運用・検索向け
- `jsonl`: legacy single-file
- `memory`: 再起動で消去

`history-retention-days: 0` は経過日数による削除を無効にし、`history-size: 0` は件数による削除を無効にします。

JSONL から SQLite への初回移行:

```yaml
chat:
  history-sqlite-migrate-jsonl: true
```

検索:

```yaml
search:
  enabled: true
  result-limit: 50
```

本文、送信者、日時、source、system/event の有無を検索できます。大きすぎる limit は DB と応答サイズの負荷になります。

### 公開メッセージへの返信

```yaml
reply:
  game-click:
    enabled: true
    local-game-chat: true
  game-command-format: "&8[&dReply&8] &f{player}&7: &f{message}"
  game-preview:
    enabled: true
    format: "&7{sender}: {preview}"
    max-length: 120
  game-prefix:
    enabled: true
    text: "↪ [Reply] "
```

KWC が描画した Minecraft メッセージの URL 以外の部分をクリックすると、次のコマンドが入力欄に準備されます。

```text
/kchat reply <messageId>
```

返信を送信するには:

```text
/kchat reply <messageId> <message>
```

権限:

```text
kwc.reply
```

`local-game-chat: true` はローカルのゲームチャット表示を同等のクリック可能コンポーネントへ置き換えます。最終表示を別のチャット整形プラグインに任せる必要がある場合は無効にしてください。無効でも Web→game と relay の返信処理は継続します。

URL 部分は通常のリンクを開く動作を維持し、返信コマンドを提案するのは URL 以外の本文部分だけです。

### ピン留めメッセージ

```yaml
pinned:
  enabled: true
  max-pins: 20
  show-to-logged-out: true
  count-display: MESSAGE
  preserve-uploads: true
```

`pinned.count-display` は `MESSAGE`（既定：バーに残り件数）、`TITLE`（ダイアログのタイトル横に総件数）、`BOTH`、`NONE` を指定できます。公開チャットとグループチャットに適用されます。

通常履歴とは別に保存され、top bar から開きます。参照 upload は cleanup から保護できます。公開チャットとグループチャットの **ピン留めしたユーザー** 表示は、通常のユーザー名と同じ表示名 / 実アカウント名モードに従います。構造化されたピン留めユーザー情報を持たない旧公開ピンは、保存済みラベルを fallback として使用します。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `search`
- `reply`
- `pinned`
- `chat.history`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- 検索は現在 DOM だけでなく server-retained history を検索します。
- reply metadata は stable target を保存し、pin order は message order と別管理です。

検索は保存履歴を参照し、Reply は元メッセージの権威情報を保持し、ピンは保存メッセージを参照します。移動時はスクロール anchor を維持します。

## トラブルシューティング

- 結果なしは retention/scope/deletion の可能性があります。
- reply preview 欠落は元メッセージが保持されていない可能性があります。

---

← [通知と Web Push](05-notifications.md) · [ドキュメントホーム](README.md) · [プロフィール・プレゼンス・ブロック](07-profiles-presence-blocking.md) →
