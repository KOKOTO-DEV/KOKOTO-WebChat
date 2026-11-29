# 私信（DM）

> **功能位置：** 私信按钮 → 会话

[文档首页](README.md)

## 使用方法

- 从**私信**打开一对一会话。
- DM 支持搜索、回复、回应、上传、已读、输入状态和跳到最新。
- 用户只能删除自己发送的 DM；DM 不提供置顶。

### 详细用法

### 私信

Minecraft 中的私信历史与实时通知支持点击操作：点击私信对象名称会把现有 `/kchat dm <player> ` 放入输入框，点击消息正文会准备 `/kchat reply dm-<internal-id> `。该 internal ID 仅在服务器内部使用；实际发送前 KWC 会重新验证玩家确实属于该私信会话。URL 部分仍保持正常打开链接操作。保存的 DM 若属于 Reply，实时接收/发送 echo 与历史记录都会使用与公开聊天相同的 `reply.game-preview` / `reply.game-prefix` 配置。若通过 Web 发送 DM，而已绑定的发送玩家此时在线，该消息也会显示在发送者自己的 Minecraft 聊天中。

Web 端选择私信 Reply 后，会保存与原消息的真实回复关系。KWC 验证目标是否属于同一会话，保存规范化的发送者/预览快照并显示引用；如果本地仍有原消息，还可以跳转到原文。reply metadata 会在重启后保留。跨服务器私信回复使用稳定的 relay message ID，而不是另一台服务器的本地数字数据库 ID。

私信默认关闭。

私信会话列表和标题会显示小型保留期徽章。`30` 表示 30 天，`∞` 表示无时间限制，`30 −` 表示**不按天数自动删除**。悬停或点击可查看说明；消息数量上限仍可能生效。设置 `direct-message.show-retention-indicator: false` 仅隐藏徽章，不会改变删除规则。

```yaml
direct-message:
  enabled: true
  storage: "auto"
  retention-days: 0
  show-retention-indicator: true
  max-messages-per-thread: 0
  max-message-length: 500
  allow-web-send: true
  allow-game-send: true
  capture-game-whispers: true
  notify-on-login: true
  notify-on-message: true
  web-unread-badge: true
  confirm-delete: true
```

收件人必须能够通过 UUID 识别。除了本地加入记录与已绑定账号之外，只要 relay 过来的游戏消息或已绑定 Web 消息包含 `playerUuid`，KWC 就会把发送者的显示名与真实 Minecraft 名称登记到新建私信的收件人搜索中。因此，在公开聊天中见过的其他服务器玩家也可以通过普通私信搜索找到。最新身份保存在 `known-display-names.yml` 中，重启后仍可搜索。没有玩家 UUID 的访客或 Discord 消息不会登记。`storage: auto` 仅在公开聊天存储为 JSONL 时让私信也使用 JSONL，否则使用 SQLite；也可以明确指定 `sqlite` 或 `jsonl`。

5.3.0 的 DM 不再提供消息级 **仅对我隐藏**。用户只能删除自己发送的 DM；删除后会从双方会话中移除，并清除仍引用该消息的 Reply snapshot。`direct-message.confirm-delete` 控制删除确认框。接收者不能删除收到的 DM。跨服务器删除只有在目标 peer 确认成功后才会移除源服务器副本。

游戏命令：

```text
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm list next
/kchat dm list prev
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
```

权限：

```text
kwc.dm
```

### 15.1 捕获 Minecraft 私聊命令

`capture-game-whispers: true` 时，下列命令会复制到同一 KWC 私信会话：

```text
/w /msg /tell /whisper /m /pm /message /t
```

KWC 不会替换同服务器正常的 Minecraft 私聊，而是为发送者与接收者各记录一份副本。远程目标使用 `name@server-id`，同样的别名会被改写为 `/kchat dm name@server-id <message>`，再通过已认证的跨服务器私信 relay 发送。未带服务器限定的 `/kchat dm <name>` 只会解析当前服务器上的玩家。`/r` 与 `/reply` 不包含目标，因此不会被拦截，仍由服务器现有的私聊插件处理。

### 15.2 发送与已读状态

正常成功送达不会显示状态标签。`Sending` 只在本地发送请求尚未完成时显示，`Failed · Retry` 只在无法确认送达时显示，均位于时间戳旁。每条私信还会显示已读状态：`Unread` 表示唯一收件人尚未阅读，`✓` 表示已读；群聊仍使用人数计数。跨服务器私信由接收服务器通过认证 relay 返回已读确认，因此发送端也会显示相同状态。最新确认是幂等的，并会在打开会话时重新发送，使临时 relay/HTTP 故障可以在之后自动修复。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `direct-message`
- `reply`
- `notifications`
- `ui`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- DM 使用稳定 UUID/账号身份，而不是显示名。
- 已读位置和通知目标按会话保存，Relay 远程 DM 也保留来源身份。

DM 按账户/UUID 而不是显示名识别。已读位置、回复元数据、删除权限和 Relay ACK 都由服务器验证；移动端始终使用 single-pane。

## 故障排除

- 会话缺失：检查目标身份、屏蔽、保留策略和 Relay 可达性。
- 移动端输入时仅在用户仍位于最底部时继续跟随最新消息。


## 管理员统一显示设置

私信／群聊保留期限标记、消息删除与退出群聊确认、图片预览及表情大小由**管理 → 设置**统一应用到整个服务器。这些项目不再提供账号个人设置，以前保存的个人值也不再生效。个人主题、字体和通知设置仍可使用。

---

← [公共聊天](02-public-chat.md) · [文档首页](README.md) · [群聊](04-group-chat.md) →
