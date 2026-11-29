# トラブルシューティング

[ドキュメントホーム](README.md)

## 使い方

- まず presentation を特定します: Standalone/map adapter、desktop/mobile、PiP 有無。
- 同じ account で公開/DM/group の差を再現します。
- 正確な steps、screenshot/video、log を集めます。

### 詳しい使い方

### トラブルシューティング早見表

### ページが開かない

- `enabled: true` を確認
- `http.host` / `http.port` を確認
- port conflict を確認
- reverse proxy upstream が `127.0.0.1:8899` を向いているか確認
- standalone が必要なら `frontend.standalone.enabled` を有効化

### BlueMap にチャットボタンが出ない

- `adapters.bluemap.auto-install` を有効化
- `adapters.bluemap.auto-patch-webapp-conf` を有効化
- BlueMap path を確認
- install/patch log を確認
- `/kchat reload` は通常 `bluemap reload light` を要求するため、必要時のみ `/bluemap reload light` を手動実行
- browser cache を refresh

### ログインできない

- HTTPS domain と cookie path を確認
- link code の期限を確認
- login lockout log を確認
- `auth.password-login` を確認
- administrator IP restriction を確認

### Web chat が game に届かない

- `chat.send-web-chat-to-game: true` を設定
- player が online か確認
- chat-format plugin conflict を確認
- relay message は `server-relay.delivery.game: true` を確認

### Game chat が Web に届かない

- `chat.broadcast-ingame-chat-to-web: true` を設定
- player permission と event cancellation を確認
- 別 chat plugin が event を排他的に消費していないか確認

### Reply click が動かない

- `reply.game-click.enabled` を有効化
- local game message は `local-game-chat` を有効化
- chat-format plugin conflict を確認
- URL 部分が reply ではなくリンクを開くのは正常動作

### Emoji token が文字のまま表示される

- KWC emoji file の存在を確認
- ImageEmojis-Bero の共有 folder/permission を確認
- `replaceInCommands` を有効化
- `/emojis reload` と `/emojis update` を実行
- relay server 間で一致する emoji file を確認

### Relay が 403 を返す

- 両 server が同じ relay group で相互に peer 登録しているか確認
- peer ID が remote `server-id` と完全一致するか確認
- direct relay は request ごとに独立認証します。相互に同じ group の peer と同じ shared secret を設定しているか確認してください。forwarding では受信元として設定された peer と選択される次 hop peer の両方が HTTPS である必要があります
- relay config 変更後は両側を reload

### Relay が 401 を返す

- group ID と group shared secret を両 server で比較
- 双方が完全に同じ group secret を使用しているか確認します。初回設定は 1 台の空値から生成して他サーバーへコピーし、手動 non-empty secret は 32 文字以上必要です
- proxy が signed relay header/body を変更していないか確認
- server clock sync と replay/nonce diagnostic を確認

### Discord prefix が重複する

- 全 server が同じ修正版を使うことを確認
- 別 plugin が relay message を repost していないか確認
- DiscordSRV が game chat を転送する場合は `game-relay-mode: "discordsrv"` を維持

### Web Push が動かない

- HTTPS を確認
- notification permission を確認
- Service Worker / Push API 対応を確認
- iOS は Home Screen にインストールした Web app を使用
- VAPID subject と key file を確認

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `http`
- `security`
- `notifications`
- `server-relay`
- `upload`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- 全 presentation 共通 failure は Core/shared frontend、1 host のみなら adapter/presentation geometry の可能性が高いです。
- UI 症状に関係なく server authorization が最終 authority です。

ブラウザー/表示、HTTP/SSE、認証/権限、保存、Relay、任意連携のどこで失敗しているかを分離して確認します。

## トラブルシューティング

- mobile keyboard は bottom 状態と manual resize 有無を記録します。
- browser-only failure は clean profile で再試験します。

## ビルドの待機と診断ログ

Forge が `listLibraries` で止まったように見える場合は、`.build-cache/build-logs/` の実行別ログを確認してください。この MCP ステップはライブラリを解決・ダウンロードします。最後のステップ名だけでは失敗原因を確定できません。Windows Gradle の既定の制限は無出力 1,200 秒、全体 7,200 秒です。状態表示は制限時間を延長しません。`KWC_BUILD_IDLE_TIMEOUT_SECONDS` と `KWC_BUILD_TIMEOUT_SECONDS` で変更できます（0 はその制限を無効化）。プロジェクト・キャッシュ・一時フォルダーのドライブ空き容量も確認してください。既定の事前検査基準 3 GiB は、48 種類すべてのビルドに十分な容量を保証するものではありません。`kwc-platform-forge\build-target.bat 1.20.2 --fast` で対象を先に確認し、公開前に全対象の clean ビルドを実行してください。

---

← [アップグレードと移行](15-upgrades-migration.md) · [ドキュメントホーム](README.md) · [リファレンス](17-reference.md) →
