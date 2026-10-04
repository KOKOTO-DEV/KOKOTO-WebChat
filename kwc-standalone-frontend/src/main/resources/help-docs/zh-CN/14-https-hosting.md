# HTTPS 与 Web 托管

[文档首页](README.md)

## 使用方法

- 公网部署请通过 Caddy/Nginx 等可信反向代理使用 HTTPS。
- 直接 HTTP 仅用于可信/本地测试。
- 保持 Standalone/API 路径与 public prefix 一致。

### 详细用法

### HTTP、HTTPS 与公开 URL

### 6.1 直接 HTTP

建议仅用于测试环境或受信任的内网。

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

### 6.2 同域 HTTPS 反向代理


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

公开路径示例：

```text
https://map.example.com/
https://map.example.com/chat/api
https://map.example.com/chat
```

通常保持 `frontend.standalone.api-base-url`、`upload.public-base-url` 与 `emoji.public-base-url` 为空，让它们自动跟随当前公开 API 地址。

### 6.3 受信任代理处理

只有直接连接来源位于 `http.trusted-proxies` 时，才接受其提供的 `X-Forwarded-For`。直接 HTTP、不经过反向代理时应保持该列表为空。

临时诊断：

```yaml
http:
  log-client-ip-resolution: true
```

确认后请关闭。

#### 反向布局：standalone 位于 `/`，BlueMap 位于 `/chat/`

也可以使用与默认布局相反的方式。内部 standalone 路径仍保持 `/`，设置 `http.public-prefix: ""`，仅将 `/chat/` 去掉前缀后转发到 BlueMap，其余路径全部转发到 KWC。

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

公开路径：

```text
https://map.example.com/       KWC standalone
https://map.example.com/api    KWC API
https://map.example.com/chat/  BlueMap
```

不要把 `frontend.standalone.path` 改为 `/chat`。外部路径由 reverse proxy 与 `http.public-prefix` 决定。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `http`
- `frontend.public-url`
- `http.trusted-proxies`
- `web-push.subject`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 无显式 override 时，KWC 解析前端/上传/表情共用的规范 public API base。
- trusted proxy 决定安全/速率限制使用的真实 client IP。

可由 Caddy/Nginx 终止 TLS。public URL、trusted proxy、SSE 代理和 same-origin 路径会影响 WebChat 和 Web Push 的可靠性。

## 故障排除

- 常见问题：重复 `/chat/api`、错误 CORS、SSE 代理 buffering、信任任意 `X-Forwarded-For`。
- Web Push 需要安全浏览器上下文。

---

← [Relay 与多服务器](13-relay-multi-server.md) · [文档首页](README.md) · [升级与迁移](15-upgrades-migration.md) →
