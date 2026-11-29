# DM（ダイレクトメッセージ）

> **機能の場所:** DM ボタン → 会話

[ドキュメントホーム](README.md)

## 使い方

- **メッセージ**から 1 対 1 会話を開きます。
- DM は検索、返信、reaction、upload、既読、typing、最新へ移動に対応します。
- 削除できるのは自分が送信した DM のみで、DM に pin はありません。

### 詳しい使い方

### ダイレクトメッセージ

Minecraft の DM 履歴/ライブ通知は操作可能です。DM 相手名をクリックすると既存の `/kchat dm <player> ` が入力欄に入り、本文をクリックすると `/kchat reply dm-<internal-id> ` が準備されます。この internal ID はサーバー内部専用で、送信時に KWC が本人がその DM thread の参加者か再検証します。URL 部分は通常の URL を開く動作を維持します。保存された DM が Reply の場合、ライブ受信/送信 echo と履歴はいずれも public chat と同じ `reply.game-preview` / `reply.game-prefix` 設定を使用します。Web から送信した DM も、連携済み送信者が Minecraft にオンラインなら本人のゲームチャットへ表示されます。

Web で DM の Reply を選ぶと、元メッセージとの実際の返信関係を保存します。KWC は同じ thread のメッセージか検証し、正規化した送信者/preview snapshot を保存して参照を表示し、ローカルに原文が残っていればそこへ移動できます。reply metadata は再起動後も保持されます。サーバー間 DM の返信では他サーバーのローカル数値 DB ID を使わず、安定した relay message ID を使います。

DM は既定で無効です。

DM 一覧と会話タイトルに小さな保存期間バッジを表示します。`30` は保存期間 30 日、`∞` は期間制限なし、`30 −` は**期間による自動削除の対象外**です。ホバーまたはタップで説明を確認できます。メッセージ数上限は引き続き適用される場合があります。`direct-message.show-retention-indicator: false` は表示だけを無効化します。

```yaml
direct-message:
  enabled: true
  storage: "auto"
  retention-days: 0
  show-retention-indicator: true
  max-messages-per-thread: 0
  max-message-length: 500
  allow-web-send: true
  allow-game-send: true
  capture-game-whispers: true
  notify-on-login: true
  notify-on-message: true
  web-unread-badge: true
  confirm-delete: true
```

受信者は UUID で識別できる必要があります。ローカル参加履歴や連携アカウントだけでなく、relay 経由の game/linked-web message に `playerUuid` が含まれる場合、その送信者の表示名と実 Minecraft 名を新規 DM 検索へ登録します。これにより公開チャットで見た別サーバーの送信者も通常の DM 検索から選択できます。最新 identity は `known-display-names.yml` に保存され、再起動後も検索できます。UUID のない guest/Discord message は登録しません。`storage: auto` は公開チャット storage が JSONL の場合だけ DM も JSONL を使い、それ以外は SQLite を使います。`sqlite` / `jsonl` を明示指定することもできます。

5.3.0 の DM には message 単位の **自分だけ非表示** 操作はありません。ユーザーが削除できるのは自分が送信した DM だけで、削除すると両参加者の会話から除去され、その message を参照する Reply snapshot も消去されます。`direct-message.confirm-delete` は削除確認 dialog を制御します。受信 DM を受信者が削除することはできません。cross-server delete は target peer の成功応答後に origin copy を削除します。

ゲームコマンド:

```text
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm list next
/kchat dm list prev
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
```

権限:

```text
kwc.dm
```

### 15.1 Minecraft の whisper 取り込み

`capture-game-whispers: true` の場合、次のコマンドを同じ KWC DM thread に記録します。

```text
/w /msg /tell /whisper /m /pm /message /t
```

KWC は同一サーバーの通常 whisper を置き換えず、送信者/受信者双方の DM 履歴へコピーを記録します。remote target は `name@server-id` を使い、同じ alias が `/kchat dm name@server-id <message>` に書き換えられて認証済みサーバー間 DM relay から送信されます。修飾のない `/kchat dm <name>` は現在サーバーの player だけを解決します。`/r` と `/reply` は相手を含まないため intercept せず既存 whisper plugin に任せます。

### 15.2 送信・既読状態

通常の成功送信には状態ラベルを付けません。`Sending` はローカル送信要求が処理中の間だけ、`Failed · Retry` は配信確認に失敗した場合だけ timestamp 横に表示します。各 DM の既読状態も timestamp 横に表示され、`Unread` は唯一の受信者が未読、`✓` は既読です。group chat は人数ベースの表示を使います。cross-server DM では受信側が認証済み relay で read acknowledgement を返すため、送信元でも同じ状態になります。最新 acknowledgement は冪等で、conversation を開いたとき再送されるため一時的な relay/HTTP 障害も後から修復できます。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `direct-message`
- `reply`
- `notifications`
- `ui`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- DM は表示名ではなく安定した UUID/account identity を使います。
- 既読位置と通知 target は会話単位で保存され、Relay DM も origin identity を保持します。

DM は表示名ではなくアカウント/UUID で識別します。既読位置、Reply、削除権限、Relay ACK はサーバーで検証します。モバイルは常に single-pane です。

## トラブルシューティング

- thread がない場合は target identity、block、retention、Relay reachability を確認します。
- mobile composing の最新追従はユーザーが最下部にいる時だけ維持されます。


## 管理者共通の表示設定

DM／グループの保存期間バッジ、メッセージ削除・グループ退出の確認、画像プレビュー、絵文字サイズは、**管理者 → 設定**でサーバー全体に適用します。これらのアカウント別設定は提供せず、以前保存した個人の値も適用しません。個人のテーマ・フォント・通知設定は引き続き使用できます。

---

← [公開チャット](02-public-chat.md) · [ドキュメントホーム](README.md) · [グループチャット](04-group-chat.md) →
