# Relay とマルチサーバー

[ドキュメントホーム](README.md)

## 使い方

- Relay は複数 KWC server を接続し選択 chat/event data を運びます。
- 対応機能は Relay-wide / local scope を選べます。
- remote user は origin-server identity を保持し同名 user を誤統合しません。

### 詳しい使い方

### サーバー間 Relay

KOKOTO WebChat 5.3.2 は Relay v2 trust/暗号化モデルを維持する **Relay Protocol 2.2** を使用します。public chat、cross-server 1:1 DM/read/delete/reaction/typing、remote event の参照/参加、remote public profile 参照を 2.x capability で処理し、group chat room は local のままです。各 peer は `public-chat`, `event`, `dm`, `profile` の送信/受信を独立して許可または拒否できます。

Relay v2 は `groups -> peers` 構造です。各 group は 1 つの shared secret を持ち、peer は server ID、API URL、enabled state のみを持ちます。初回設定では 1 台のサーバーで `shared-secret: ""` のまま起動/リロードし、その `config.yml` に生成された値を同じ group の他サーバーへコピーします。既存の空でない secret は自動再生成されず、32 文字未満の手動 secret は invalid のままです。両側は同じ group で相互に peer 登録する必要があり、同一 peer ID を複数 local group に登録できません。

```yaml
server-relay:
  enabled: true
  server-id: "server1"
  groups:
    - id: "main"
      shared-secret: ""
      forwarding:
        enabled: false
      peers:
        - id: "server2"
          url: "https://server2.example.com/chat/api"
          enabled: true
```

direct relay は 5.0.0 と同じ request 単位の方式です。`/relay/v2/message` が HKDF-SHA256 directional key と AES-256-GCM で暗号化・認証された payload を独立して運びます。`/relay/v2/handshake` は状態を保持しない診断用 identity/health probe で、direct routing を制御しません。direct HTTP は warning 付きで利用できます。forwarding は同一 group 内で peer 単位に判定され、http:// peer はその peer を通る forwarding だけ除外され、他の https:// peer は引き続き利用できます。

Relay v2 は E2EE ではなく hop-by-hop authenticated encryption です。中継 server は次 hop 用に payload を復号・再暗号化する trusted participant です。group secret が漏洩した場合は group 全体で rotate してください。

5.0.0 → 5.1.0 初回 migration は旧 flat topology から group を推測せず relay を無効化します。v2 group を明示的に定義してから `server-relay.enabled: true` に戻し `/kchat reload` を実行してください。

詳細は `docs/ja/13-relay-multi-server.md` を参照してください。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `server-relay`
- `discordsrv`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- Relay capability `game` は Event 対応を通知し、特定 Event の照会・操作転送には `game-request` メッセージを使用します。
- Relay Protocol 2.2 は canonical event/message と delete capability を運びます。
- ownership/management authority は origin に残り、remote block は origin server + UUID を使います。

Relay は署名付き・capability 制限付き envelope を交換し、source/send/receive ポリシーで種類ごとに制御します。

## トラブルシューティング

- remote traffic 不足は server ID、peer URL/TLS、source filter、両側 log を確認します。
- server ID を重複させないでください。

---

← [Standalone・アダプター・PiP](12-standalone-adapters.md) · [ドキュメントホーム](README.md) · [HTTPS と Web ホスティング](14-https-hosting.md) →
