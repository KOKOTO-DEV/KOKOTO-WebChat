# 安装与首次启动

[文档首页](README.md)

## 使用方法

- 安装与 Minecraft loader/platform 匹配的构建，并启动一次服务器以生成 KWC 文件。
- 检查 `config.yml`，选择 Standalone 和/或地图适配器，在网络/认证准备完成后设置 `enabled: true`。
- 打开 Web 页面并完成 KWC 账号绑定/登录。

### 详细用法

### 插件概述

KOKOTO WebChat 用于把 Minecraft 服务器聊天连接到浏览器。5.4.0 提供 Bukkit/Paper/Spigot，以及 Fabric 1.18.2～26.3、NeoForge 1.20.2～26.3、Forge 1.18.2～26.3 exact-target 构建。

支持：

- 嵌入 BlueMap 的聊天面板
- 不依赖 BlueMap 的 standalone 页面
- 嵌入模式与 standalone 同时使用
- 游戏与 Web 双向公开聊天
- 持久化私信会话与群聊房间
- DiscordSRV 集成
- 多个 Minecraft 服务器之间的公开聊天中继

默认 HTTP 端口为 `8899`，API 路径前缀为 `/api`，standalone 内部路径为 `/`，默认反向代理将其公开为 `/chat`。

### 环境要求

必需：

- 支持平台：Bukkit/Paper/Spigot **1.18～26.3**、Fabric exact-target **1.18.2～26.3**、NeoForge exact-target **1.20.2～26.3**、Forge exact-target **1.18.2～26.3**
- 所选 Minecraft/server target 要求的 Java。Bukkit 构建以 Java 17 为目标。Fabric/NeoForge/Forge exact-target 构建脚本会按 Minecraft target 选择 JDK 17/21/25；26.x 使用 Java 25。
- Bukkit 系可向 `plugins/` 安装 JAR，Fabric/NeoForge/Forge 可向 `mods/` 安装平台 JAR 的权限

可选集成：

- BlueMap
- DiscordSRV
- ImageEmojis-Bero 1.9.x
- Caddy 或 Nginx

公网部署时不要直接公开 `8899`，建议绑定到 `127.0.0.1:8899`，再通过 HTTPS 反向代理发布。

### 安装与首次启用

1. Bukkit/Paper/Spigot 将对应 JAR 放入 `plugins/`；Fabric/NeoForge/Forge 将对应平台 JAR 放入 `mods/`。
2. 启动服务器一次。
3. 确认 `<KWC data dir>/config.yml`。`<KWC data dir>` 在 Bukkit 系为 `plugins/KOKOTO-WebChat`，在 Fabric/NeoForge/Forge 为 `config/KOKOTO-WebChat`。
4. 新配置默认使用 `enabled: false`。
5. 检查 URL、存储方式、保留期限、认证和上传限制。
6. 配置需要的功能后设置 `enabled: true`。
7. 重启服务器或执行 `/kchat reload`。

```yaml
config-version: "5.4.0"
release-version: "5.4.0"
enabled: false
```

禁用时不会启动 Web 服务、聊天转发和清理任务，但管理员仍可使用 `/kchat reload`。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `enabled`
- `update-check`
- `http`
- `frontend`
- `adapters`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- KWC Core 负责聊天/认证/存储策略，平台模块桥接 Minecraft API，适配器发布共享浏览器客户端。
- Standalone 与各地图适配器使用同一 API/状态模型。

KWC 将加载器/平台层、加载器无关 core、生成的 WebChat 前端、可选地图适配器和 Standalone 分离。浏览器使用 HTTP API + SSE，可选 Relay 使用签名流量连接多个服务器。

## 故障排除

- 启动失败：检查 Java/MC/loader 目标、端口冲突和 config 解析错误。
- 页面能打开但聊天失败：检查 API base URL、HTTPS/CORS 和 `/api/config`。

---

[文档首页](README.md) · [公共聊天](02-public-chat.md) →

### 5.4.0 纯 Web 账号注册

Web 注册**默认关闭**。若允许不拥有 Minecraft 账号的用户注册，请设置 `auth.enabled: true`、`auth.password-login: true` 和 `auth.online-registration: true`，执行 `/kchat reload`，然后在退出登录的 Web 登录窗口中打开注册标签。对外服务请使用 HTTPS。Web 用户名允许 3～16 位英文字母、数字和下划线 `_`，首字符也可以是数字或下划线，重复检查不区分大小写。纯 Web 账号登录名为 `web:<username>`。密码长度由 `auth.registration-password-min-length`（默认12，范围8～128）和 `auth.registration-password-max-length`（默认128，范围为最小值～256）配置。既有密码在登录时不受新长度规则限制。

Web 登录默认需要 `web:<username>`。配置 `auth.web-login-without-prefix: true`（默认 `false`）后，只要没有同名 Minecraft/本地账号，即可仅输入用户名登录。如果存在同名账号，请使用 `web:<username>` 明确选择 Web 账号。

纯 Web 账号拥有独立于 Minecraft 的个人资料 UUID 和默认或自定义头像；玩家加入 Minecraft 时会建立另一个游戏 UUID 账号。**名称相同不会自动关联**。双向账号关联和历史 DM/群聊记录合并尚未包含在 5.4.0 中。升级前请备份 `accounts.yml`。

