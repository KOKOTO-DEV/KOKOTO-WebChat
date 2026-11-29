# 管理与权限

> **功能位置：** 管理 → 内容过滤器

[文档首页](README.md)

## 使用方法

- 管理员/版主从 Admin 和用户资料管理区域管理用户。
- 常见操作：聊天/上传限制、角色变更、消息/活动管理、过滤、账号/会话。
- 版主能力可逐项授予。

### 详细用法

### Web 控制台命令面板

```yaml
commands:
  enabled: false
  allow-all: false
  min-role: "ADMIN"
  show-button: true
  run-from-chat-input: false
  show-when-input-starts-with-slash: true
  require-confirm: true
  max-length: 0
  broadcast-result-to-web-chat: false
```

`broadcast-result-to-web-chat: true` 时，Web 命令执行通知会同时发布到公开 Web 聊天并显示给当前在线游戏玩家。现有控制台/审计日志保持不变，不会因为游戏内显示再额外写一份日志。

`allow-all: true` 允许从 Web 账号执行任意控制台命令，非常危险。必须配合 HTTPS、管理员 IP 限制、强密码和命令预设。

```yaml
commands:
  presets:
    - id: "day"
      label: "设置为白天"
      description: "将当前世界时间设置为白天。"
      command: "time set day"
      confirm: true
```

### 管理与审核

```yaml
moderation:
  enabled: true
  allow-web-admin-panel: true
  allow-moderator-message-delete: true
  allow-moderator-guest-mute: true
  default-mute-minutes: 60
```

以上 5 个 `moderation.*` 策略键是 **仅限 config.yml 的设置**。它们不会作为可编辑项出现在 Web Admin 设置页面中；如需修改，请编辑 `config.yml` 后 reload KWC。这些值控制 Web 审核功能是否可用以及审核员允许执行的操作范围。

功能包括：

- 消息删除与公共聊天置顶/删除操作显示
- 管理置顶
- 游客/IP 禁言
- 按用户设置聊天/上传限制并删除自定义资料图片
- 按 moderator 设置委派 capability
- 查看和撤销会话
- Emoji 文件管理
- 上传与存储用量
- 私聊元数据管理
- 控制台命令面板

### 28.1 私聊元数据超级管理员

```yaml
private-chat-super-admins:
  - "ExactMinecraftName"
  - "00000000-0000-0000-0000-000000000000"
```

元数据视图可显示私信/群组的标题与参与者、消息数、大致存储占用、保留状态、锁定/自动删除排除以及保留的元数据管理功能。旧的清理预览计数 workflow 不属于 5.3.3。

`direct-message.admin-audit.enabled` 是默认关闭的只读私信正文审计开关。只有明确列在 `private-chat-super-admins` 中的账号可以使用，审计视图不能发送、回复、删除消息或更新已读状态。每次分页读取都会记录为 `admin.dm-audit-read`。`group-chat.admin-audit.enabled` 是独立的只读群聊正文审计开关。

### 28.2 审计日志

```yaml
audit:
  enabled: true
  directory: "audit"
```

管理操作默认追加写入 `<KWC data dir>/audit` 下按日期划分的文件；审计记录本身不会显示在 Web 管理界面中。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `admin`
- `moderation`
- `content-filter`
- `commands`
- `audit`
- `private-chat-super-admins`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 最终授权由服务器完成，UI 控件显示/隐藏不是权威依据。
- KWC 全局角色与群房间角色分离。

所有管理操作都由服务器重新授权；隐藏 UI 不是安全边界。全局角色、房间角色、委托能力、私聊元数据超级管理员和审计是不同概念。

## 故障排除

- 按钮可见但被拒绝：检查具体 capability 和目标保护。
- 不要仅依据前端 DOM 判断权限。


## 网页设置 (5.4.0)

**管理 → 设置**可以调整置顶消息数量显示（`MESSAGE/TITLE/BOTH/NONE`）、私信/群聊保留期限标记、操作确认、图片/YouTube/外部媒体预览、表情大小、剪贴板上传、搜索、网页注册与服务器公告。配置经过验证后保存到`config.yml`，并通知在线浏览器。**置顶消息数量显示仅管理员可以更改。**

私信／群聊保留期限标记、消息删除与退出群聊确认、图片预览及表情大小由**管理 → 设置**统一应用到整个服务器。这些项目不再提供账号个人设置，以前保存的个人值也不再生效。个人主题、字体和通知设置仍可使用。

---

← [活动](10-events.md) · [文档首页](README.md) · [Standalone、适配器与 PiP](12-standalone-adapters.md) →
