# HTTPS & Web Hosting

[Documentation home](README.md)

## How to use

- For public deployment, publish KWC through HTTPS with Caddy/Nginx or another trusted reverse proxy.
- Direct HTTP is appropriate only for trusted/local testing.
- Keep Standalone/API paths consistent with the public prefix.

### More detail

### HTTP, HTTPS, and Public URLs

### 6.1 Direct HTTP

Recommended only for testing or a private network.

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

### 6.2 Same-Domain HTTPS Reverse Proxy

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

Public paths:

```text
https://map.example.com/          BlueMap
https://map.example.com/chat/api  KOKOTO WebChat API
https://map.example.com/chat Standalone chat
```

Normally leave `frontend.standalone.api-base-url`, `upload.public-base-url`, and `emoji.public-base-url` empty. They then follow the active public API base automatically.

#### Alternative: standalone at `/`, BlueMap at `/chat/`

This is the inverse of the default layout. Keep the internal standalone route at `/`, set `http.public-prefix: ""`, proxy `/chat/` to BlueMap with that prefix stripped, and send every other path to KWC.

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

Public paths become:

```text
https://map.example.com/       KWC standalone
https://map.example.com/api    KWC API
https://map.example.com/chat/  BlueMap
```

Do not change `frontend.standalone.path` to `/chat`; the external placement is controlled by the reverse proxy and `http.public-prefix`.


### 6.3 Trusted Proxy Handling

`X-Forwarded-For` is accepted only from direct peers listed in `http.trusted-proxies`. Keep the list empty for direct HTTP.

Temporary diagnostic option:

```yaml
http:
  log-client-ip-resolution: true
```

Disable it after confirming the proxy and resolved client IP.

## Settings / operation

The most relevant top-level configuration areas are:

- `http`
- `frontend.public-url`
- `http.trusted-proxies`
- `web-push.subject`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- KWC resolves a canonical public API base shared by frontend/uploads/emoji unless explicitly overridden.
- Trusted proxies determine the real client IP used by security/rate limits.

KWC can serve HTTP directly while Caddy/Nginx terminates TLS. Correct public URLs, forwarded client IP trust, WebSocket-equivalent SSE proxy behavior, and same-origin paths determine browser reliability and Web Push eligibility.

## Troubleshooting

- Common failures: duplicated `/chat/api`, wrong CORS, proxy buffering for SSE, or trusting arbitrary `X-Forwarded-For`.
- Web Push requires a secure browser context.

---

← [Relay & Multi-Server](13-relay-multi-server.md) · [Documentation home](README.md) · [Upgrades & Migration](15-upgrades-migration.md) →
