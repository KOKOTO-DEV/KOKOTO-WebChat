# 公共聊天

> **功能位置：** 主聊天窗口

[文档首页](README.md)

## 使用方法

- 在主面板中阅读/发送公共消息。
- 同一界面提供回复、@提及、回应、搜索、上传、置顶和跳到最新。
- 访客可见性与发送权限遵循服务器策略。

### 详细用法

### Web UI 基本结构

主要区域：

- 公开消息列表
- 输入框
- 登录/退出
- 私信和群聊菜单
- 搜索
- 置顶消息
- Emoji 选择器
- 文件上传
- 通知设置
- 管理和审核面板

从 5.0.0 开始，登录用户的视觉设置可保存为多个 KWC 账号配置，只有访客继续使用浏览器本地 preset。窗口位置/尺寸、最小化状态、最后选择的配置 ID 和 Web Push 注册仍保存在 localStorage/设备本地。登录用户的通知类型与关键词提醒按账号共享，而不是按浏览器保存。登录用户的通知收件箱按账号共享，PC 与移动端会同步最近项目、已读/未读状态、清空状态和徽标数量。

```yaml
ui:
  language: "en-US"
  language-fallback: "en-US"
  time-zone: "local"
  theme: "system"
  opacity: 0.92
  resizable: true
  remember-window-size: true
```

语言：`en-US`, `ko-KR`, `ja-JP`, `zh-CN`

主题：`system`, `dark`, `light`, `high-contrast`

### 公开聊天

### 8.1 游戏到 Web


```yaml
chat:
  broadcast-ingame-chat-to-web: true
```

普通 Minecraft 聊天会发布到公开 Web 聊天，发送者名称遵循 `player-display.mode`。

### 8.2 Web 到游戏


```yaml
chat:
  send-web-chat-to-game: true
  web-user-to-game-format: "[Web] {player}: {message}"
  web-guest-to-game-format: "[Web Guest] {guest}: {message}"
  web-admin-to-game-format: "[Web Admin] {player}: {message}"
```

仅配置的格式模板会解析旧式 `&` 颜色代码，不会任意改写用户消息正文的颜色。

### 8.3 Web 到 Web


```yaml
chat:
  broadcast-web-chat-to-web: true
```

公开 Web 消息会通过 SSE 推送到其他已连接的浏览器客户端。

### 8.4 消息长度


```yaml
chat:
  max-message-length: 120
  max-url-message-length: 2048
```

`0` 表示不限制。

### 8.5 消息令牌

KOKOTO WebChat 可以在消息保存或中继前替换管理员配置的 `:alias:` 令牌。内置 alias 只提供英文默认值，管理员可以改成或追加任意语言的 alias。

- `:enter:`, `:newline:`, `:nextline:`, `:linebreak:`, `:br:` → 换行 1 次
- `:blankline:`, `:emptyline:`, `:paragraphbreak:` → 留 1 个空行
- `:tab:`, `:indent:` → 配置数量的空格（默认 4）

未知令牌保持原样，因此不会破坏 ImageEmojis/自定义表情令牌。不会解释 `:\n:` 这类反斜杠 escape。`custom` 可添加仅包含可打印文本的替换。Minecraft 中普通 CR/LF 仍按原有规则压成单行，只有 `newline`/`blank-line` alias 产生的换行会在最终游戏投递时作为明确的多条聊天行发送。服务器中继的游戏显示也要求接收端具备相同的 4.7.0 token-line 支持。

YAML 列表设置同时支持 inline（`aliases: [bullet, arrow]`）和 block（`aliases:` 下一行使用 `- bullet`）形式。缩进只能使用普通 ASCII 空格，不能使用 tab 或全角空格。无效配置会在 `/kchat reload` 停止在线服务之前被拒绝，因此当前运行配置和 UI 语言会继续保持。

```yaml
message-tokens:
  enabled: true
  max-replacements-per-message: 24
  newline:
    aliases: [enter, newline, nextline, linebreak, br]
  blank-line:
    aliases: [blankline, emptyline, paragraphbreak]
  tab:
    aliases: [tab, indent]
    spaces: 4
  custom: {}
```

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `chat`
- `message-tokens`
- `reply`
- `pinned`
- `search`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 历史/操作使用 HTTP API，实时传输使用 SSE。
- 浏览器对历史记录做虚拟化，并在加载旧记录或移动端键盘变化时保持消息 anchor。

公开消息由服务器最终裁定。游戏、Web 和允许的 Relay 输入会规范化为统一存储消息模型，再通过 SSE 推送给浏览器；大量历史使用虚拟滚动。

## 故障排除

- 实时消息不到达：检查 SSE 与反向代理 buffering。
- 视图跳动：确认页面/API 构建一致，并禁用浏览器扩展复测。

---

← [安装与首次启动](01-installation.md) · [文档首页](README.md) · [私信（DM）](03-direct-messages.md) →
