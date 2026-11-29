# 通知と Web Push

> **機能の場所:** ユーザー設定 → 通知設定

[ドキュメントホーム](README.md)

## 使い方

- 通常の公開チャット外部通知は idle の 1 回通知です。既定 30 分（15/30/60/120 分）未確認の後、最初の通常メッセージだけ通知し、公開チャットを再確認するまで以降は外部通知しません。
- 通常のグループチャット通知は部屋ごとの burst 制限で、未確認の最初の 3 件だけ通知/Push し、それ以降は通知受信箱の未読には残りますが、その部屋を確認するまで外部通知しません。
- キーワード、@メンション、返信は通常メッセージの idle/burst 制限を回避します。
- 既定では対象メッセージを実際に確認すると通知受信箱の該当項目を削除します。この動作は通知受信箱下部のオプションで変更できます。

- account notification inbox は browser notification/Web Push と別管理です。
- inbox を開くだけでは一括既読になりません。既定では実際の target message を見ると通知を削除し、この option は inbox で無効化できます。
- **すべて既読**は項目を残し、**通知を消去**は項目を削除します。

### 詳しい使い方

### システム/イベント通知

```yaml
announcements:
  broadcast-to-web-chat: true
```

既定で ON: join、quit、first join、death、advancement、server start/stop。

既定で無効: world、gamemode、level、bed、Web login/logout。

i18n key がある場合は Web UI language に合わせて表示できます。

### ブラウザー通知と Web Push

5.0.0 ではログインユーザーのキーワード/通知種別設定をアカウントデータに保存し、ブラウザーや端末間で共有します。Windows/モバイルなど表示条件が異なる場合はアカウントごとに複数の UI プロファイルを保存でき、ウィンドウ位置・サイズ・最小化状態・Web Push endpoint は端末ローカルのままです。プロファイル上限と JSON import/export の可否は Web Admin で管理します。同じアカウントでログインした KWC 画面のどれか 1 つでも実際に表示・フォーカスされ、チャットが最小化されておらず、DM/グループ画面が開き、現在の thread/room ID が新着対象と完全一致する場合だけ閲覧中と判定します。この短時間のブラウザー/タブ heartbeat は、閲覧端末自体に Web Push subscription がなくてもサーバーへ送られます。いずれかの active client がその会話を閲覧している間は、同じアカウントの接続中 KWC タブすべてでその DM/グループのブラウザー通知とアカウント共通通知 inbox 追加を抑止し、すべての Web Push subscription からも送信前に除外します。別ルーム、画面を閉じた状態、非表示/非フォーカス、最小化中なら閲覧していないものとして通常の通知配信に戻ります。通知 inbox や DM/グループ room を開くだけでは保存済み通知を消費せず、未読/既読行は視覚的に区別されます。既定 ON の **対象メッセージを読んだら通知一覧からその通知を削除** は一般 Chat 設定ではなく通知 inbox 下部の一括操作ボタン直上に表示され、正確な public/DM/Group target message が実際に visible になった場合だけ対応通知を削除します。そこで無効にするとその項目は **既読** として残り、**すべて既読にする** は非破壊の一括既読、**通知を消去** は保存済み項目の削除です。 通常の public chat 通知は idle 時間で制限されます。public chat を実際に確認していない時間が 15/30/60/120 分（既定 30 分）を超えた後、最初の通常メッセージだけ browser/Web Push を送り、public chat を再度確認するまで後続の通常メッセージは外部通知しません。Group の通常メッセージは room ごとに未確認の最初の 3 件だけ browser/Web Push を送り、その後も通知 inbox には未読として蓄積しますが、その room を再確認するまで外部通知は silent になります。keyword、@mention、reply は各 category が有効ならこの通常メッセージ制限を迂回します。


server-side 表示 profile は次で制御します。

```yaml
ui:
  user-profiles:
    enabled: true
    max-profiles: 5
    allow-import-export: true
```

`max-profiles` は 0-20。profile import/export は表示設定のみが対象で、session/identity/Push/device window data は含みません。



```yaml
notifications:
  enabled: true
  only-when-hidden: true
  notify-normal-chat: true
  notify-dm: true
  notify-group-chat: true
  notify-mentions: true
  notify-replies: true
  notify-reactions: true
  notify-system: true
  notify-keywords: true
```

ユーザーは Chat settings で許可された通知カテゴリをさらに ON/OFF できます。**絵文字リアクション**は 1 つの checkbox が live browser notification と background/mobile Web Push の両方に共通適用され、各 browser/device では対応する配信方式だけが動作します。**@メンション**は `@` の直後に登録済みの実名または表示名が続く場合だけ成立します。各 `@` では一致する登録名の最長一致を優先し、その表示名を完全に共有する複数アカウントはすべて通知対象になるため、共通表示名をチーム呼び出しとしても使えます。ログインユーザーの選択は account 単位、guest は browser-local です。server 側の `false` はユーザー側で上書きできません。**Message preview は標準仕様**として対象 browser notification / Web Push に常時使用され、user/admin 用の個別 checkbox はありません。

```yaml
web-push:
  vapid-public-key: ""
  vapid-private-key: ""
  subject: "mailto:admin@example.com"
  notification-title: ""
  ttl-seconds: 300
```

VAPID key が空なら plugin が永続 key を生成します。iOS/iPadOS は Home Screen web app が必要な場合があります。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `notifications`
- `web-push`
- `admin-alerts`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

通知受信箱の時刻は、再接続後などに通知を遅れて検出した時刻ではなく、対象メッセージ／イベントが実際に発生した時刻を使用します。DM／グループの要約フォールバック通知は可能な限り最新メッセージに結び付けられ、旧形式のルーム ID のみの要約通知は、その会話を実際に最新位置まで表示した場合にだけ整理されます。

- 通常 public chat は idle one-shot（既定 30 分、15/30/60/120）です。
- 通常 group は room ごとに未確認の最初 3 件だけ外部通知し、その後は inbox unread のみ増えます。keyword/@mention/reply は制限を回避します。

モバイルでは、ページが foreground に戻った時、ソフトキーボードの開閉、画面回転、browser UI による visual viewport の変化でも、同じ exact-message 可視判定を直ちに再実行します。これらのイベント自体では通知を消費せず、正確な target が実際に表示されている場合だけ既読/削除します。

通知受信箱はアカウント記録で、OS/ブラウザーへの実配送とは分離されています。外部通知を抑制しても未読受信箱項目は保持できます。

## トラブルシューティング

- Push が来ない場合は HTTPS、browser permission、Service Worker、`web-push` を確認します。
- 通知が多い場合は account preference と priority category match を確認します。

## サーバーの分離と表示時の既読処理

Push の登録は公開 API URL のオリジンとパスごとに分離されます。サーバーごとに異なる公開 API URL と `web-push.notification-title` を設定してください。同じログイン情報や VAPID キーはサーバーの識別子にはなりません。更新後は各サーバーのページを再読み込みし、必要に応じて通知を再度有効にしてください。通知をクリックしなくても、対象のメッセージが実際に表示されると通知一覧で既読になります。モバイルのキーボードなどで実表示領域の外に隠れたメッセージは既読にしません。通知一覧と OS に表示済みの Push は別のものです。

---

← [グループチャット](04-group-chat.md) · [ドキュメントホーム](README.md) · [検索・返信・ピン](06-search-replies-pins.md) →
