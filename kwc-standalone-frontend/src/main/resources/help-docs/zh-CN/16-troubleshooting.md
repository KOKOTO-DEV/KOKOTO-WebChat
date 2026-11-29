# 故障排除

[文档首页](README.md)

## 使用方法

- 先确定展示环境：Standalone/地图适配器、桌面/移动端、是否 PiP。
- 用同一账号复现并记录公共聊天/DM/群聊差异。
- 收集精确步骤、截图/视频和相关日志。

### 详细用法

### 故障排查速查

### 页面打不开

- 确认 `enabled: true`
- 检查 `http.host` 与 `http.port`
- 检查端口冲突
- 确认反向代理 upstream 指向 `127.0.0.1:8899`
- 需要 standalone 页面时启用 `frontend.standalone.enabled`

### BlueMap 中没有聊天按钮

- 启用 `adapters.bluemap.auto-install`
- 启用 `adapters.bluemap.auto-patch-webapp-conf`
- 检查 BlueMap 路径
- 查看安装/补丁日志
- `/kchat reload` 通常会请求 `bluemap reload light`；仅在必要时手动执行 `/bluemap reload light`
- 刷新浏览器缓存

### 登录失败

- 检查 HTTPS 域名与 cookie path
- 确认绑定码是否过期
- 查看登录锁定日志
- 检查 `auth.password-login`
- 检查管理员 IP 限制

### Web 聊天没有进入游戏

- 设置 `chat.send-web-chat-to-game: true`
- 确认有玩家在线
- 检查聊天格式插件冲突
- relay 消息还需确认 `server-relay.delivery.game: true`

### 游戏聊天没有进入 Web

- 设置 `chat.broadcast-ingame-chat-to-web: true`
- 检查玩家权限与事件是否被取消
- 检查其他聊天插件是否独占消费该事件

### 点击 Reply 没有反应

- 启用 `reply.game-click.enabled`
- 本地游戏消息还需启用 `local-game-chat`
- 检查聊天格式插件冲突
- URL 部分打开链接而不是触发回复属于正常行为

### 表情 token 仍显示为文字

- 确认 KWC 表情文件存在
- 检查 ImageEmojis-Bero 共用目录与权限
- 启用 `replaceInCommands`
- 执行 `/emojis reload` 与 `/emojis update`
- 确认所有 relay 服务器上的表情文件一致

### Relay 返回 403

- 确认两台服务器在同一 relay group 中相互登记
- 确认 peer ID 与远端 `server-id` 完全一致
- direct relay 会逐请求独立认证；请确认双方在同一 group 中使用相同 shared-secret 互相登记 peer。若涉及 forwarding，则收到该消息的 peer 与所选下一跳 peer 都必须配置为 HTTPS
- 修改 relay 配置后重载两端

### Relay 返回 401

- 对比两端 group ID 与 group shared secret
- 确认双方使用完全相同的 group secret。首次设置应只在一台服务器上从空值生成并复制到其他服务器；手工 non-empty secret 仍需至少 32 个字符
- 确认代理没有修改签名使用的 relay header/body
- 检查服务器时钟同步与 replay/nonce 诊断

### Discord 前缀重复

- 确认所有服务器运行相同修正版
- 检查是否有其他插件重新发送 relay 消息
- DiscordSRV 已转发游戏聊天时保持 `game-relay-mode: "discordsrv"`

### Web Push 不工作

- 确认 HTTPS
- 检查通知权限
- 检查 Service Worker 与 Push API 支持
- iOS 使用安装到主屏幕的 Web 应用
- 检查 VAPID subject 与 key 文件

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `http`
- `security`
- `notifications`
- `server-relay`
- `upload`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 所有展示模式都失败通常指向 Core/共享前端；单一 host 失败更可能是 adapter/presentation geometry。
- 无论 UI 表现如何，服务器授权始终是最终权威。

先区分问题发生在浏览器/呈现、HTTP/SSE、认证/权限、存储、Relay 还是可选集成，再针对该边界排查。

## 故障排除

- 移动端键盘问题请记录是否在最底部以及窗口是否手动调整过大小。
- 仅浏览器问题请使用干净配置复测。

## 构建等待与诊断日志

如果 Forge 看似停在 `listLibraries`，请查看 `.build-cache/build-logs/` 中每次执行的日志。此 MCP 步骤会解析和下载依赖，仅凭最后一个步骤名称不能确定失败原因。Windows Gradle 默认限制为无输出 1,200 秒、总运行 7,200 秒，状态提示不会延长限制。可用 `KWC_BUILD_IDLE_TIMEOUT_SECONDS` 和 `KWC_BUILD_TIMEOUT_SECONDS` 调整（0 表示关闭相应限制）。请检查项目、缓存和临时目录所在磁盘的剩余空间。默认预检查下限 3 GiB 不代表足以完成全部 48 个构建。先用 `kwc-platform-forge\build-target.bat 1.20.2 --fast` 检查问题目标，发布前再执行所有目标的 clean 构建。

---

← [升级与迁移](15-upgrades-migration.md) · [文档首页](README.md) · [参考](17-reference.md) →
