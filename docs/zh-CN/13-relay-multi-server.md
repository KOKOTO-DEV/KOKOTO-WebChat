# Relay 与多服务器

[文档首页](README.md)

## 使用方法

- Relay 连接多个 KWC 服务器并传输选定的聊天/活动数据。
- 支持的功能可选择 Relay 全局或本地范围。
- 远程用户保留来源服务器身份，避免同名用户被合并。

### 详细用法

### 多服务器中继

KOKOTO WebChat 5.3.2 使用保留 Relay v2 信任/加密模型的 **Relay Protocol 2.2**。public chat、跨服务器 1:1 DM/read/delete/reaction/typing、远程活动查询/参加以及远程公开 profile 查询通过 2.x capability 处理；group chat room 仍为本地功能。每个 peer 都可以独立允许或阻止 `public-chat`、`event`、`dm`、`profile` 的发送与接收。

Relay v2 采用 `groups -> peers`。每个 group 只有一个 shared secret，peer 只保存 server ID、API URL 与 enabled 状态。首次设置时，可只在一台服务器上保留 `shared-secret: ""` 并启动/重载，然后把其 `config.yml` 中自动生成的值复制到同一 group 的其他服务器。已有的非空 secret 不会自动重新生成；手工 secret 不足 32 字符时保持 invalid。双方必须在同一个 group 中互相登记 peer，同一个 peer ID 不能登记到多个本地 group。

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

direct relay 采用逐请求模式：`/relay/v2/message` 使用 HKDF-SHA256 派生的方向性密钥与 AES-256-GCM 独立认证并传输加密负载。`/relay/v2/handshake` 只是无状态的诊断 identity/health probe，不控制 direct routing。直接 HTTP 仍可在警告状态下使用；forwarding 按 peer 单独过滤，只有对应的 http:// peer 会被排除，同组其他 https:// peer 仍可参与转发。

Relay v2 是 hop-by-hop authenticated encryption，而不是 E2EE。中继服务器是 trusted participant，会解密 payload 后再为下一 hop 重新加密。若 group secret 泄露，必须在该 group 的所有成员服务器上轮换 secret。

首次从 5.0.0 → 5.1.0 迁移时，不会根据旧的扁平拓扑猜测 v2 组，而是先禁用 Relay。请显式配置 v2 组后，再设置 `server-relay.enabled: true` 并执行 `/kchat reload`。

完整 protocol 与运维说明见 `docs/zh-CN/13-relay-multi-server.md`。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `server-relay`
- `discordsrv`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- Relay capability `game` 用于声明 Event 支持；针对特定 Event 的查询/操作转发使用 `game-request` 消息。
- Relay Protocol 2.2 传输规范事件/消息并支持删除 capability。
- 所有权/管理权留在来源端；远程个人屏蔽使用来源服务器 + UUID。

Relay 对等端交换签名且按 capability 限制的 envelope，并通过 source/send/receive 策略按数据类型控制。

## 故障排除

- 远程消息缺失：检查双方 server ID、peer URL/TLS、source 过滤和日志。
- 不要重复 server ID。

---

← [Standalone、适配器与 PiP](12-standalone-adapters.md) · [文档首页](README.md) · [HTTPS 与 Web 托管](14-https-hosting.md) →
