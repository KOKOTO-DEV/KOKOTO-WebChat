# 搜索、回复与置顶

> **功能位置：** 会话标题栏 → 搜索 / 置顶消息

[文档首页](README.md)

## 使用方法

- 在公共聊天、DM、群聊中搜索仍保留的消息。
- 回复保存目标引用/预览。公共聊天与群聊有置顶面板，DM 刻意没有。
- 查看旧历史时可跳到最新。

### 详细用法

### 历史记录与搜索

推荐 SQLite：

```yaml
chat:
  history-storage: "sqlite"
  history-sqlite-file: "history.db"
  history-retention-days: 5
  history-size: 0
  history-page-size: 80
```

- `sqlite`：推荐用于搜索与长期运行
- `jsonl`：旧式单文件存储
- `memory`：重启后丢失

`history-retention-days: 0` 表示禁用按保存天数清理，`history-size: 0` 表示禁用按消息条数清理。

JSONL 首次导入 SQLite：

```yaml
chat:
  history-sqlite-migrate-jsonl: true
```

搜索：

```yaml
search:
  enabled: true
  result-limit: 50
```

可按正文、发送者、日期时间、来源、是否包含系统/事件消息搜索。过大的结果数会增加数据库、内存和响应负载。

### 公开消息回复

```yaml
reply:
  game-click:
    enabled: true
    local-game-chat: true
  game-command-format: "&8[&dReply&8] &f{player}&7: &f{message}"
  game-preview:
    enabled: true
    format: "&7{sender}: {preview}"
    max-length: 120
  game-prefix:
    enabled: true
    text: "↪ [Reply] "
```

点击 KWC 在 Minecraft 中渲染的消息正文中非 URL 部分，会在输入框准备：

```text
/kchat reply <messageId>
```

发送回复：

```text
/kchat reply <messageId> <message>
```

权限：

```text
kwc.reply
```

`local-game-chat: true` 会把本地游戏聊天替换为等价的可点击组件。如果其他聊天格式插件必须负责最终显示，可将其关闭；关闭后 Web→游戏与 relay 回复仍可正常工作。

URL 部分继续执行打开链接操作，只有非 URL 的正文部分会准备回复命令。

### 置顶消息

```yaml
pinned:
  enabled: true
  max-pins: 20
  show-to-logged-out: true
  count-display: MESSAGE
  preserve-uploads: true
```

`pinned.count-display` 可设为 `MESSAGE`（默认：栏内剩余数量）、`TITLE`（窗口标题旁显示总数量）、`BOTH` 或 `NONE`。适用于公开聊天和群聊。

置顶消息独立于普通历史。引用的上传文件可避免被清理。管理按钮需要在管理面板临时开启。公共聊天和群组聊天中的 **置顶者** 会与普通用户名称一样遵循显示名 / 实际账号名切换。对于没有结构化置顶者信息的旧公共置顶记录，会继续使用已保存的名称作为 fallback。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `search`
- `reply`
- `pinned`
- `chat.history`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 搜索查询服务器保留历史，而不仅是当前 DOM。
- 回复元数据保存稳定目标信息，置顶顺序与消息顺序分开保存。

搜索读取已保存历史，回复保留原消息权威元数据，置顶引用已保存消息；跳转和历史分页会保持滚动 anchor。

## 故障排除

- 无结果可能来自保留期、范围或删除。
- 回复预览缺失可能是原消息已不再保留。

---

← [通知与 Web Push](05-notifications.md) · [文档首页](README.md) · [资料、在线状态与屏蔽](07-profiles-presence-blocking.md) →
