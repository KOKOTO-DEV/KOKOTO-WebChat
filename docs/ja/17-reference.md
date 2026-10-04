# リファレンス

[ドキュメントホーム](README.md)

## 使い方

- `/kchat docs [ko|en|ja|zh]` は各言語の Docs を開きます。`/kchat wiki` または `/kchat wiki en` は英語 Wiki を開き、`/kchat wiki ko|ja|zh` は該当言語の Docs に接続します。
- 他 command は auth/account、DM/group/reply、`/kchat game`、権限付き admin です。
- このページは quick index として使います。

### 詳しい使い方

### コマンド一覧

ユーザーコマンド:

```text

`english`、`korean`、`japanese`、`chinese`、`한국어`、`日本語`、`中文`、`简体中文` などの言語名エイリアスも使用できます。
/kchat auth <code>
/kchat password <newPassword>
/kchat status
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
/kchat reply <messageId> <message>
/kchat group list
/kchat group <room> <message>
/kchat group send <room> <message>
/kchat group read <room> [pageSize]
/kchat group next
/kchat group prev
```

管理者コマンド:

```text
/kchat reload
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
/kchat guest mute <guest|ip> <value> [minutes] [reason]
/kchat guest unmute <guest|ip> <value>
/kchat guest list
/kchat sessions
/kchat revoke <username>
```

root alias:

```text
/kchat
```

group alias:

```text
/kchat gc
```

### 権限リファレンス

```text
kwc.auth
kwc.webchat
kwc.dm
kwc.reply
kwc.group
kwc.admin
kwc.update.notify
```

User permission は default true、`kwc.admin` と `kwc.update.notify` は OP default です。

### データファイルとバックアップ

```text
<KWC data dir>/config.yml
<KWC data dir>/history.db
<KWC data dir>/direct-messages.db
<KWC data dir>/group-messages.db
<KWC data dir>/web-push-subscriptions.jsonl
<KWC data dir>/emojis/
<KWC data dir>/uploads/
<KWC data dir>/audit/
```

バックアップ対象は設定、DB/JSONL、絵文字、必要なアップロード、Push subscription/VAPID key です。SQLite は正常停止後にコピーすることを推奨します。

### リロードと再起動

`/kchat reload`:

- 多くの config 変更
- HTTP service と relay の再生成
- UI default 更新

Restart 必須:

- JAR 交換
- Java code 変更
- load order 変更

`/kchat reload` は `bluemap reload light` を自動要求します。asset がまだ古い場合または自動実行に失敗した場合は `/bluemap reload light` を手動実行してください。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `config.yml`
- `lang/*.yml`
- `/kchat`
- `permissions`
- `data files`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。
オフライン Help は WebChat と同じ KWC HTTP API から配信されます。ブラウザには Markdown 原文ではなくレンダリング済み HTML が返され、見出し、リスト、表、コードブロック、内部文書リンク、安全な外部リンクが利用できます。各ローカルページの上部/下部には同じ言語のオンライン GitHub 文書と英語 Wiki へのリンクがあります。公式 `en` / `ko` / `ja` / `zh-CN` 文書は JAR に内蔵されます。起動時に `plugins/KOKOTO-WebChat/docs/_template/en/` と `docs/TRANSLATING.md` が更新されるので、翻訳するときはテンプレートを `docs/<locale>/` にコピーして編集してください。カスタム locale フォルダーは KWC 更新で上書きされません。解決順は server custom locale → bundled official locale → bundled English です。


## 動作の仕組み

- Core は loader-neutral、platform module が Bukkit/Fabric/Forge/NeoForge API を bridge します。
- browser frontend は ordered fragment から `inner.js`/wrapper asset に生成され、Relay Protocol 2.2 が 5.3.x contract です。

コマンド、権限、設定キー、データファイル、プロトコル、ビルド境界をまとめる低レベル資料です。通常は先に機能ページを参照してください。

## トラブルシューティング

- exact default は同じ build 同梱 `config.yml` を基準にします。
- command availability は `/kchat` help と server permission を基準にします。

---

← [トラブルシューティング](16-troubleshooting.md) · [ドキュメントホーム](README.md)
