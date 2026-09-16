# HTTPS と Web ホスティング

[ドキュメントホーム](README.md)

## 使い方

- 外部公開は Caddy/Nginx 等の trusted reverse proxy で HTTPS 化します。
- 直接 HTTP は trusted/local test 用です。
- Standalone/API path と public prefix を一致させます。

### 詳しい使い方

### HTTP・HTTPS・公開 URL

### 6.1 直接 HTTP

テストまたはプライベートネットワーク用途に限定して使用することを推奨します。

```yaml
http:
  host: "0.0.0.0"
  port: 8899
  path-prefix: "/api"
  cors-origin: "*"
adapters:
  bluemap:
    api-base-url: ""
```

### 6.2 同一ドメインの HTTPS リバースプロキシ


```yaml
http:
  host: "127.0.0.1"
  port: 8899
  path-prefix: "/api"
  public-prefix: "/chat"
  cors-origin: "https://map.example.com"
  trusted-proxies:
    - "127.0.0.1"
    - "::1"
adapters:
  bluemap:
    enabled: true
    api-base-url: ""
frontend:
  standalone:
    enabled: true
    path: "/"
    api-base-url: ""
```

公開例:

```text
https://map.example.com/
https://map.example.com/chat/api
https://map.example.com/chat
```

通常は `frontend.standalone.api-base-url`、`upload.public-base-url`、`emoji.public-base-url` を空にし、現在の公開 API base に追従させます。

### 6.3 信頼するプロキシの処理

`X-Forwarded-For` は、直接接続元が `http.trusted-proxies` に登録されている場合だけ受け入れます。リバースプロキシを使わない直接 HTTP では一覧を空にします。

IP 判定確認用:

```yaml
http:
  log-client-ip-resolution: true
```

確認後は無効にしてください。

#### 逆配置: standalone を `/`、BlueMap を `/chat/`

標準配置とは逆にすることもできます。内部 standalone path は `/` のまま、`http.public-prefix: ""` に設定し、`/chat/` だけ prefix を除去して BlueMap に送り、それ以外を KWC に送ります。

```yaml
http:
  host: "127.0.0.1"
  port: 8899
  path-prefix: "/api"
  public-prefix: ""

frontend:
  standalone:
    enabled: true
    path: "/"
    api-base-url: ""

adapters:
  bluemap:
    enabled: true
    api-base-url: ""
```

公開 path:

```text
https://map.example.com/       KWC standalone
https://map.example.com/api    KWC API
https://map.example.com/chat/  BlueMap
```

`frontend.standalone.path` を `/chat` に変更しません。外部配置は reverse proxy と `http.public-prefix` が決めます。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `http`
- `frontend.public-url`
- `http.trusted-proxies`
- `web-push.subject`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- 明示 override がなければ frontend/upload/emoji 共通の canonical public API base を解決します。
- trusted proxy は security/rate limit の client IP 判定に影響します。

Caddy/Nginx で TLS 終端できます。public URL、trusted proxy、SSE proxy、same-origin 構成が WebChat/Web Push の安定性に影響します。

## トラブルシューティング

- よくある問題は `/chat/api` 重複、CORS、SSE proxy buffering、任意 `X-Forwarded-For` trust です。
- Web Push は secure context が必要です。

---

← [Relay とマルチサーバー](13-relay-multi-server.md) · [ドキュメントホーム](README.md) · [アップグレードと移行](15-upgrades-migration.md) →
