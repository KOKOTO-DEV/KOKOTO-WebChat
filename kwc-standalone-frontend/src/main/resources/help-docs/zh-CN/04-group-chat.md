# 群聊

> **功能位置：** 群聊按钮 → 聊天室

[文档首页](README.md)

## 使用方法

- 在**群聊**中创建/加入房间并多人交流。
- 搜索、回复、回应、上传、置顶、已读人数和输入状态都以房间为单位。
- owner/admin/member 是房间角色，与 KWC 全局角色分离。

### 详细用法

### 群聊

Minecraft 中的群聊消息也支持点击操作：点击群组/发送者区域会把现有 `/kchat group <room> ` 放入输入框，点击消息正文会准备该群组消息的回复目标。发送前 KWC 会重新确认当前群组成员身份，URL 部分继续保持正常打开链接操作。

Web 端的群聊 Reply 同样作为 metadata 保存。只有目标属于同一房间且发送者当前仍是成员时才接受；发送者与预览内容从已保存的原消息生成。reply metadata 重启后仍保留，本地历史中有原消息时可跳转过去。

每个房间的设置中都有 **显示成员加入/退出通知** 选项。启用后，实际成员关系变化会保存为 `member_join` / `member_leave` 事件，并显示在群聊历史以及在线成员的游戏通知中。主动加入或接受邀请会生成加入事件；主动离开、被踢出或被封禁导致成员关系移除时会生成退出事件。**关闭群聊窗口、切换房间或隐藏房间都不等于退出，不会生成退出事件。** 成员事件仅用于提示，不能作为 Reply 目标。

群聊房间列表和标题会显示小型保留期徽章。`30` 表示 30 天，`∞` 表示无时间限制，`30 −` 表示**不按天数自动删除**。悬停或点击可查看说明；消息数量上限仍可能生效。设置 `group-chat.show-retention-indicator: false` 仅隐藏徽章。

```yaml
group-chat:
  enabled: true
  allow-web-send: true
  allow-public-rooms: true
  allow-room-passwords: true
  retention-days: 30
  show-retention-indicator: true
  max-messages-per-room: 1000
  max-message-length: 500
  max-rooms-per-user: 20
  max-members-per-room: 50
  max-room-name-length: 32
  invite-expire-hours: 72
  sqlite-file: "group-messages.db"
```

Web 功能包括：创建公开/私有房间、以 PBKDF2 哈希保存的可选房间密码、邀请与接受/拒绝、离开、隐藏/恢复房间、房间设置、未读追踪、room-local owner/admin/member 角色、置顶消息、全房间消息删除、普通成员自删策略、踢出/屏蔽/解除屏蔽成员，以及转移所有权。

每条群聊消息都会显示接收者已读状态。数字表示“发送时已经是成员、当前仍是房间成员且尚未阅读”的接收者人数，发送者本人不计入。未读人数降为 0 后显示 `✓`。正常成功送达本身不额外显示状态标签。

游戏命令：

```text
/kchat group
/kchat group list
/kchat group rooms
/kchat group <room|id> <message>
/kchat group send <room|id> <message>
/kchat group read <room|id> [pageSize]
/kchat group next
/kchat group prev
```

别名：

```text
/kchat gc ...
```

权限：

```text
kwc.group
```

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `group-chat`
- `reply`
- `pinned`
- `search`
- `notifications`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 每个房间独立保存成员、房间角色、已读位置和通知 burst 状态。
- Relay 可传输允许的群消息，但房间权限仍以来源端为准。

每个房间独立保存成员关系、房间本地 owner/admin/member、已读位置、置顶和历史。Relay 不会绕过源服务器的成员/权限检查。

## 故障排除

- 权限异常时请区分房间 admin 与 KWC moderator/admin。
- 普通群外部提醒达到每房间 burst 上限后停止，但通知箱未读仍会累计。

---

← [私信（DM）](03-direct-messages.md) · [文档首页](README.md) · [通知与 Web Push](05-notifications.md) →
