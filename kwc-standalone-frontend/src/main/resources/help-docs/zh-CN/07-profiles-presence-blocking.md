# 资料、在线状态与屏蔽

> **功能位置：** 个人资料 / 用户设置

[文档首页](README.md)

## 使用方法

- 从用户名打开资料，在自己的资料中管理显示信息/可见状态。
- 紧凑列表显示一个代表在线状态，资料页可分别显示 Game/Web。
- 屏蔽按个人/账号生效，会隐藏相关内容和输入状态。屏蔽键统一使用实际 Minecraft UUID，因此同一账号会在所有 Relay 服务器上一并屏蔽，而不是按服务器分别屏蔽。KWC 发送到游戏内的聊天也使用同一屏蔽列表；在 Bukkit/Paper 上，原生玩家聊天的接收者列表同样会过滤被屏蔽的发送者。

### 详细用法

### 账号绑定与登录

### 10.1 绑定 Minecraft 账号

先在 Web UI 生成绑定码，然后在游戏内执行：

```text
/kchat auth <code>
```

所需权限：

```text
kwc.auth
```

相关设置：

```yaml
auth:
  enabled: true
  link-code-length: 6
  link-code-expire-seconds: 180
  link-code-cooldown-seconds: 3
  link-code-max-per-minute: 10
```

### 10.2 密码登录

在游戏内设置 Web 登录密码：

```text
/kchat password <newPassword>
/kchat status
```

```yaml
auth:
  password-login: true
  remember-session-days: 30
```

密码以哈希形式保存，但 HTTP 登录流量本身不会加密。公网部署应使用 HTTPS。

### 10.3 角色

可用角色：

- `USER`
- `MODERATOR`
- `ADMIN`
- 未登录访客

按权限自动授予管理员角色：

```yaml
auth:
  auto-admin-from-permission: true
  admin-permission: "kwc.admin"
```

### 10.4 本地管理员账号

可以创建不绑定 Minecraft UUID 的 Web 本地管理员账号。

```yaml
admin:
  allow-local-admin-accounts: true
```

命令：

```text
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
```

### 10.5 会话管理

```text
/kchat sessions
/kchat revoke <username>
```

`revoke` 会撤销该用户的有效会话，并通知已连接的浏览器认证已失效。

### 登录与连接安全

```yaml
security:
  login-fail-limit: 5
  login-fail-window-seconds: 300
  login-lock-seconds: 600
  max-sse-connections-per-ip: 10
  max-sse-connections-total: 500
```

`0` 表示禁用对应限制。

管理员登录 IP 限制：

```yaml
admin:
  allow-admin-login-from: []
```

公网管理员账号应使用 HTTPS 与强密码。

### 游客聊天与验证码

```yaml
guest:
  enabled: true
  allow-custom-name: true
  name-prefix: "Guest-"
  cooldown-seconds: 6
  max-messages-per-minute: 50
  block-player-name-spoofing: true
```

`block-player-name-spoofing` 会阻止游客冒用已知玩家名称。需要额外保护的管理员或服务器名称可以加入 `blocked-names`。

验证码：

```yaml
captcha:
  mode: "math"
  math-complexity: "normal"
  expire-seconds: 120
  require-on-each-message: false
  pass-valid-minutes: 120
```

`captcha.mode` 支持 `off` / `math` / `text` / `mixed`。算术题不显示 `Solve:` 等语言相关前缀，只显示 `7 + 5 = ?` 形式的表达式。`captcha.math-complexity` 可选 `easy`（一位数加减）、`normal`（加减乘）、`hard`（更大数值并包含可整除的除法）。字符验证码的“输入代码”提示会随 KWC 语言本地化。

游客/IP 禁言命令：

```text
/kchat guest mute guest <name> [minutes] [reason]
/kchat guest mute ip <address> [minutes] [reason]
/kchat guest unmute guest <name>
/kchat guest unmute ip <address>
/kchat guest list
```

### 玩家名称、悬停和点击

```yaml
player-display:
  mode: "name"
  strip-colors: true
```

支持 `name`、`display-name`、`custom-name`。

游戏内悬停信息：

```yaml
chat:
  game-name-hover:
    enabled: false
    text: "&f{real}"
```

占位符：`{display}`, `{real}`, `{uuid}`, `{source}`

点击名称：

- 同服务器游戏玩家：`/w <realName> `
- Web 发送者：`/kchat dm <realName> `
- 其他服务器游戏玩家：`/kchat dm <realName>@<server-id> `

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `player-display`
- `guest`
- `auth`
- `security`
- `ui.user-profiles`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 身份使用稳定账号/玩家 UUID，显示名只是展示元数据。
- Invisible/offline 必须隐藏真实 Game/Web；个人屏蔽与管理员限制相互独立。

身份以 UUID/账户为准，显示名只是呈现元数据。Invisible 会隐藏内部 Game/Web presence；个人屏蔽仅抑制自己的显示/输入状态。

## 故障排除

- 改名后请比较 UUID/账号而不是显示名。
- Invisible 状态泄露时应检查所有列表/资料界面。

---

← [搜索、回复与置顶](06-search-replies-pins.md) · [文档首页](README.md) · [回应与表情](08-reactions-emojis.md) →

### 5.4.0 纯 Web 账号注册

Web 注册**默认关闭**。若允许不拥有 Minecraft 账号的用户注册，请设置 `auth.enabled: true`、`auth.password-login: true` 和 `auth.online-registration: true`，执行 `/kchat reload`，然后在退出登录的 Web 登录窗口中打开注册标签。对外服务请使用 HTTPS。Web 用户名允许 3～16 位英文字母、数字和下划线 `_`，首字符也可以是数字或下划线，重复检查不区分大小写。纯 Web 账号登录名为 `web:<username>`。密码长度由 `auth.registration-password-min-length`（默认12，范围8～128）和 `auth.registration-password-max-length`（默认128，范围为最小值～256）配置。既有密码在登录时不受新长度规则限制。

Web 登录默认需要 `web:<username>`。配置 `auth.web-login-without-prefix: true`（默认 `false`）后，只要没有同名 Minecraft/本地账号，即可仅输入用户名登录。如果存在同名账号，请使用 `web:<username>` 明确选择 Web 账号。

纯 Web 账号拥有独立于 Minecraft 的个人资料 UUID 和默认或自定义头像；玩家加入 Minecraft 时会建立另一个游戏 UUID 账号。**名称相同不会自动关联**。双向账号关联和历史 DM/群聊记录合并尚未包含在 5.4.0 中。升级前请备份 `accounts.yml`。

