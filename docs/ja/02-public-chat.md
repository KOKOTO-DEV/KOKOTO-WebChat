# 公開チャット

> **機能の場所:** メインチャット画面

[ドキュメントホーム](README.md)

## 使い方

- メインパネルで公開メッセージを読み書きします。
- 同じ画面から返信、@mention、reaction、検索、upload、pin、最新へ移動を使えます。
- Guest の表示/送信可否は server policy に従います。

### 詳しい使い方

### Web UI

主な画面:

- 公開メッセージ一覧
- 入力欄
- ログイン・ログアウト
- DM・グループチャット
- 検索
- ピン留め
- 絵文字 picker
- アップロード
- 通知設定
- 管理・moderation panel

5.0.0 以降、ログインユーザーの表示設定は複数の KWC アカウントプロファイルとして保存できます。ゲストだけはブラウザー内のローカルプリセットを使用します。ウィンドウ位置・サイズ・最小化状態、最後に選択したプロファイル ID、Web Push 登録は localStorage / デバイスローカルのままです。ログインユーザーの通知種別とキーワード通知はブラウザー単位ではなくアカウント共通で、ログインユーザーの通知 inbox はアカウント共通で保存され、PC/モバイル間で最近の項目、既読/未読、クリア状態、バッジ数が同期されます。

```yaml
ui:
  language: "en-US"
  language-fallback: "en-US"
  time-zone: "local"
  theme: "system"
  opacity: 0.92
  resizable: true
  remember-window-size: true
```

言語: `en-US`, `ko-KR`, `ja-JP`, `zh-CN`

テーマ: `system`, `dark`, `light`, `high-contrast`

### 公開チャット

### 8.1 ゲームから Web へ


```yaml
chat:
  broadcast-ingame-chat-to-web: true
```

通常の Minecraft チャットを公開 Web チャットへ配信します。送信者名は `player-display.mode` に従います。

### 8.2 Web からゲームへ


```yaml
chat:
  send-web-chat-to-game: true
  web-user-to-game-format: "[Web] {player}: {message}"
  web-guest-to-game-format: "[Web Guest] {guest}: {message}"
  web-admin-to-game-format: "[Web Admin] {player}: {message}"
```

設定した format template の legacy `&` color は変換されますが、ユーザー本文を任意に color 変換することはありません。

### 8.3 Web から Web へ


```yaml
chat:
  broadcast-web-chat-to-web: true
```

公開 Web メッセージは SSE を通じて他の接続ブラウザへ配信されます。

### 8.4 メッセージ長


```yaml
chat:
  max-message-length: 120
  max-url-message-length: 2048
```

`0` は無制限です。

### 8.5 メッセージトークン

KOKOTO WebChat は、保存または relay の前に管理者設定の `:alias:` token を置換できます。標準 alias は英語のみで、管理者が任意の言語の alias に変更・追加できます。

- `:enter:`, `:newline:`, `:nextline:`, `:linebreak:`, `:br:` → 改行 1 行
- `:blankline:`, `:emptyline:`, `:paragraphbreak:` → 空行 1 行
- `:tab:`, `:indent:` → 設定数の space（既定 4）

未知の token はそのまま残るため、ImageEmojis/custom emoji token と共存できます。`:\n:` のような backslash escape は解釈しません。`custom` には printable text の置換を追加できます。Minecraft では通常の CR/LF は従来どおり 1 行へ flatten し、`newline`/`blank-line` alias で作成した改行だけを最終 game delivery で明示的な複数 chat line として送ります。server relay の game 表示でも受信側に同じ 4.7.0 token-line 対応が必要です。

YAML の list 設定は inline (`aliases: [bullet, arrow]`) と block (`aliases:` の次行に `- bullet`) の両形式を使用できます。indent は通常の ASCII space のみを使用し、tab と全角 space は使用できません。不正な設定は `/kchat reload` が live service を停止する前に拒否するため、現在の実行設定と UI 言語は維持されます。

```yaml
message-tokens:
  enabled: true
  max-replacements-per-message: 24
  newline:
    aliases: [enter, newline, nextline, linebreak, br]
  blank-line:
    aliases: [blankline, emptyline, paragraphbreak]
  tab:
    aliases: [tab, indent]
    spaces: 4
  custom: {}
```

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `chat`
- `message-tokens`
- `reply`
- `pinned`
- `search`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- 履歴/操作は HTTP API、live delivery は SSE を使います。
- browser は履歴を virtualize し、履歴読込や mobile keyboard 変化中も message anchor を維持します。

公開メッセージの権威はサーバーにあります。ゲーム/Web/許可された Relay 入力を共通メッセージモデルへ正規化し、SSE でブラウザーへ配信します。大量履歴は仮想スクロールで処理します。

## トラブルシューティング

- live message が来ない場合は SSE と reverse-proxy buffering を確認します。
- 表示が飛ぶ場合は page/API build の一致と browser extension を確認します。

---

← [インストールと初回起動](01-installation.md) · [ドキュメントホーム](README.md) · [DM（ダイレクトメッセージ）](03-direct-messages.md) →
