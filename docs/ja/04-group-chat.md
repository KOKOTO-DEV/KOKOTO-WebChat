# グループチャット

> **機能の場所:** グループチャット → ルーム

[ドキュメントホーム](README.md)

## 使い方

- **グループチャット**で room を作成/参加し複数人で会話します。
- 検索、返信、reaction、upload、pin、既読人数、typing は room 単位です。
- owner/admin/member は room role で KWC global role とは別です。

### 詳しい使い方

### グループチャット

Minecraft の group message は操作可能です。group/sender 部分をクリックすると既存の `/kchat group <room> ` が入力欄に入り、本文をクリックするとその group message への reply target が準備されます。送信時に KWC は現在の group membership を再確認し、URL 部分は通常のリンク動作を維持します。Reply 付き group message はライブ受信/送信 echo と履歴のすべてで public chat と同じ `reply.game-preview` / `reply.game-prefix` 表示を使用します。

Web の group Reply も metadata として保存します。同じ room の target で送信者が現在 member の場合だけ受け付け、保存済み原文から sender/preview を生成します。再起動後も保持され、ローカル履歴に原文があればそこへ移動できます。

各ルームの設定には **メンバーの入退室通知を表示** オプションがあります。有効にすると、実際の membership 変更を `member_join` / `member_leave` event として保存し、group history とオンライン member へのゲーム通知に表示します。参加または招待承認で入室 event、退出・kick・ban で membership が削除されると退室 event を生成します。**グループチャット画面を閉じる、別ルームへ切り替える、ルームを非表示にする操作は退出ではなく、退室 event を生成しません。** membership event は案内専用で Reply target にはできません。

グループ部屋の一覧とタイトルに小さな保存期間バッジを表示します。`30` は 30 日、`∞` は期間制限なし、`30 −` は**期間による自動削除の対象外**です。ホバー／タップで説明を表示します。メッセージ数の上限は別途適用されます。`group-chat.show-retention-indicator: false` は表示だけを無効化します。

```yaml
group-chat:
  enabled: true
  allow-web-send: true
  allow-public-rooms: true
  allow-room-passwords: true
  retention-days: 30
  show-retention-indicator: true
  max-messages-per-room: 1000
  max-message-length: 500
  max-rooms-per-user: 20
  max-members-per-room: 50
  max-room-name-length: 32
  invite-expire-hours: 72
  sqlite-file: "group-messages.db"
```

Web では公開/非公開ルームの作成、PBKDF2 ハッシュで保存する任意のルームパスワード、招待、承認/拒否、退出、ルームの非表示/復元、ルーム設定、未読管理、room-local owner/admin/member role、pin、room 全体の message delete、member 自己削除 policy、メンバーの kick/block/unblock、所有権移譲を利用できます。

各 group message には受信者の既読状態を表示します。数字は「送信時点で member で、現在も room member であり、まだ読んでいない受信者」の人数で、送信者自身は数えません。未読人数が 0 になると `✓` を表示します。通常の配信成功そのものにはラベルを付けません。

ゲームコマンド:

```text
/kchat group
/kchat group list
/kchat group rooms
/kchat group <room|id> <message>
/kchat group send <room|id> <message>
/kchat group read <room|id> [pageSize]
/kchat group next
/kchat group prev
```

alias:

```text
/kchat gc ...
```

権限:

```text
kwc.group
```

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `group-chat`
- `reply`
- `pinned`
- `search`
- `notifications`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- 各 room は membership、local role、既読位置、notification burst を独立保存します。
- Relay で group traffic を運んでも room authority は origin に残ります。

各ルームはメンバーシップ、ルームローカル owner/admin/member、既読、ピン、履歴を独立して保持します。Relay は元サーバーの権限検証を回避しません。

## トラブルシューティング

- 権限問題では room admin と KWC moderator/admin を区別してください。
- 通常 group push は room burst 上限後に止まりますが unread inbox は続きます。

---

← [DM（ダイレクトメッセージ）](03-direct-messages.md) · [ドキュメントホーム](README.md) · [通知と Web Push](05-notifications.md) →
