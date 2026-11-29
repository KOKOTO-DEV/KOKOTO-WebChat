# プロフィール・プレゼンス・ブロック

> **機能の場所:** プロフィール / ユーザー設定

[ドキュメントホーム](README.md)

## 使い方

- ユーザー名から profile を開き、自分の profile で表示情報/visible status を管理します。
- compact list は代表 presence 1 つ、profile は Game/Web を個別表示できます。
- block は personal/account 単位で content と typing activity を非表示にします。block key は実際の Minecraft UUID に統一されるため、同じ account は Relay server ごとに別々ではなく全 server で一度に block されます。KWC がゲームへ配信する chat にも同じ block list が適用され、Bukkit/Paper では通常の game chat の受信者にも適用されます。

### 詳しい使い方

### アカウント連携とログイン

### 10.1 Minecraft アカウントを連携する

Web UI で連携コードを発行し、ゲーム内で次を実行します。

```text
/kchat auth <code>
```

必要権限:

```text
kwc.auth
```

関連設定:

```yaml
auth:
  enabled: true
  link-code-length: 6
  link-code-expire-seconds: 180
  link-code-cooldown-seconds: 3
  link-code-max-per-minute: 10
```

### 10.2 パスワードログイン

ゲーム内で Web ログイン用パスワードを設定します。

```text
/kchat password <newPassword>
/kchat status
```

```yaml
auth:
  password-login: true
  remember-session-days: 30
```

パスワードはハッシュ化して保存されますが、HTTP のログイン通信自体は暗号化されません。公開運用では HTTPS を使用してください。

### 10.3 ロール

利用可能なロール:

- `USER`
- `MODERATOR`
- `ADMIN`
- 未ログインのゲスト

権限に基づく ADMIN 自動付与:

```yaml
auth:
  auto-admin-from-permission: true
  admin-permission: "kwc.admin"
```

### 10.4 ローカル管理者アカウント

Minecraft UUID と連携していない Web 専用管理者アカウントも作成できます。

```yaml
admin:
  allow-local-admin-accounts: true
```

コマンド:

```text
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
```

### 10.5 セッション管理

```text
/kchat sessions
/kchat revoke <username>
```

`revoke` は対象ユーザーの有効なセッションを無効化し、接続中ブラウザーへ認証失効を通知します。

### セキュリティ

```yaml
security:
  login-fail-limit: 5
  login-fail-window-seconds: 300
  login-lock-seconds: 600
  max-sse-connections-per-ip: 10
  max-sse-connections-total: 500
```

`0` は該当制限を無効化します。

管理者 login IP 制限:

```yaml
admin:
  allow-admin-login-from: []
```

公開環境では HTTPS と強い password を使用してください。

### ゲストチャットと CAPTCHA

```yaml
guest:
  enabled: true
  allow-custom-name: true
  name-prefix: "Guest-"
  cooldown-seconds: 6
  max-messages-per-minute: 50
  block-player-name-spoofing: true
```

`block-player-name-spoofing` は guest が既知の player name を名乗ることを防ぎます。管理者や server を装われたくない名前は `blocked-names` に追加できます。

Captcha:

```yaml
captcha:
  mode: "math"
  math-complexity: "normal"
  expire-seconds: 120
  require-on-each-message: false
  pass-valid-minutes: 120
```

`captcha.mode` は `off` / `math` / `text` / `mixed` をサポートします。計算問題は `Solve:` のような言語依存文を付けず `7 + 5 = ?` の式だけを表示します。`captcha.math-complexity` は `easy`（1桁の加減算）、`normal`（加減算と乗算）、`hard`（より大きい数と整数で割り切れる除算を含む）を選択します。文字コードの「コード入力」案内は KWC の選択言語で表示されます。

Mute command:

```text
/kchat guest mute guest <name> [minutes] [reason]
/kchat guest mute ip <address> [minutes] [reason]
/kchat guest unmute guest <name>
/kchat guest unmute ip <address>
/kchat guest list
```

### プレイヤー名・ホバー・クリック操作

```yaml
player-display:
  mode: "name"
  strip-colors: true
```

`name`, `display-name`, `custom-name` を使用できます。

```yaml
chat:
  game-name-hover:
    enabled: false
    text: "&f{real}"
```

Placeholder: `{display}`, `{real}`, `{uuid}`, `{source}`

名前 click:

- 同じサーバーの game player: `/w <realName> `
- Web sender: `/kchat dm <realName> `
- 他サーバーの game sender: `/kchat dm <realName>@<server-id> `

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `player-display`
- `guest`
- `auth`
- `security`
- `ui.user-profiles`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- identity は stable account/player UUID を使い、display name は表示用 metadata です。
- Invisible/offline は実 Game/Web を他ユーザーから隠し、personal block は admin restriction と別です。

識別は UUID/アカウント基準、表示名は表示メタデータです。Invisible は内部 Game/Web presence を他者から隠します。個人ブロックは自分側の表示を抑制します。

## トラブルシューティング

- 改名後は display name ではなく UUID/account を確認します。
- Invisible presence 漏れは全 list/profile surface を確認します。

---

← [検索・返信・ピン](06-search-replies-pins.md) · [ドキュメントホーム](README.md) · [リアクションと絵文字](08-reactions-emojis.md) →

### 5.4.0 Web 専用ユーザー登録

Web 登録は**既定で無効**です。Minecraft を使わずに登録できるようにするには `auth.enabled: true`、`auth.password-login: true`、`auth.online-registration: true` を設定して `/kchat reload` を実行し、ログアウト状態のログイン画面で登録タブを開いてください。公開サーバーでは HTTPS を使用します。ID は英数字と `_` の 3～16 文字で、先頭に数字や `_` も使用可能です。重複は大文字と小文字を区別せずに判定されます。Web 専用ログイン名は `web:<username>` です。パスワード長は `auth.registration-password-min-length`（既定12、8～128）と `auth.registration-password-max-length`（既定128、最小値～256）で指定します。既存パスワードのログインには新しい長さ制限を適用しません。

Web ログインには通常 `web:<username>` が必要です。`auth.web-login-without-prefix: true`（既定は `false`）にすると、同名の Minecraft/ローカルアカウントが存在しない場合にユーザー名だけでログインできます。同名のアカウントがある場合、Web アカウントには `web:<username>` を使用してください。

Web 専用アカウントは Minecraft とは別のプロフィール UUID とアバターを持ちます。Minecraft に参加すると別のゲーム UUID アカウントが作成されます。**同じ名前でも自動連携されません**。双方向のアカウント連携や DM・グループ履歴の統合は 5.4.0 に含まれません。更新前に `accounts.yml` をバックアップしてください。

