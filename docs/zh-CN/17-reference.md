# 参考

[文档首页](README.md)

## 使用方法

- `/kchat docs [ko|en|ja|zh]` 打开对应语言的 Docs。`/kchat wiki` 或 `/kchat wiki en` 打开英文 Wiki；`/kchat wiki ko|ja|zh` 则打开对应语言的 Docs。
- 其他命令族包括 auth/account、DM/group/reply、`/kchat game` 以及有权限时的 admin。
- 本页作为快速索引，不是学习功能的第一篇。

### 详细用法

### 完整命令参考

用户命令：

```text

也可以使用 `english`、`korean`、`japanese`、`chinese`、`한국어`、`日本語`、`中文`、`简体中文` 等语言名称别名。
/kchat auth <code>
/kchat password <newPassword>
/kchat status
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
/kchat reply <messageId> <message>
/kchat group list
/kchat group <room> <message>
/kchat group send <room> <message>
/kchat group read <room> [pageSize]
/kchat group next
/kchat group prev
```

管理员命令：

```text
/kchat reload
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
/kchat guest mute <guest|ip> <value> [minutes] [reason]
/kchat guest unmute <guest|ip> <value>
/kchat guest list
/kchat sessions
/kchat revoke <username>
```

根命令别名：

```text
/kchat
```

群聊别名：

```text
/kchat gc
```

### 权限

```text
kwc.auth
kwc.webchat
kwc.dm
kwc.reply
kwc.group
kwc.admin
kwc.update.notify
```

用户功能权限默认允许，`kwc.admin` 与 `kwc.update.notify` 默认仅 OP。

### 数据文件与备份

```text
<KWC data dir>/config.yml
<KWC data dir>/history.db
<KWC data dir>/direct-messages.db
<KWC data dir>/group-messages.db
<KWC data dir>/web-push-subscriptions.jsonl
<KWC data dir>/emojis/
<KWC data dir>/uploads/
<KWC data dir>/audit/
```

建议备份配置、数据库/JSONL、Emoji、需要保留的上传文件、Push 订阅和 VAPID 密钥。SQLite 最好在正常停服后复制。

### Reload 与重启

通常可由 `/kchat reload` 应用：

- 大多数配置变更
- HTTP 服务与中继重建
- UI 默认值更新

必须重启：

- 更换 JAR
- Java 代码变化
- 插件加载顺序变化

`/kchat reload` 会自动请求 `bluemap reload light`。如果资源仍未更新或自动执行失败，请手动运行 `/bluemap reload light`。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `config.yml`
- `lang/*.yml`
- `/kchat`
- `permissions`
- `data files`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。
离线帮助通过与 WebChat 相同的 KWC HTTP API 提供。浏览器收到的是渲染后的 HTML，而不是 Markdown 原文；标题、列表、表格、代码块、内部文档链接和安全的外部链接都可正常使用。每个本地页面的顶部和底部都提供同语言的在线 GitHub 文档以及英文 Wiki 链接。官方 `en`、`ko`、`ja`、`zh-CN` 文档内置于 JAR。KWC 启动时会刷新 `plugins/KOKOTO-WebChat/docs/_template/en/` 和 `docs/TRANSLATING.md`；翻译时请先把模板复制到 `docs/<locale>/` 再编辑。自定义 locale 目录不会被 KWC 更新覆盖。解析顺序为：服务器自定义语言 → 内置官方语言 → 内置英文。


## 工作原理

- Core 与 loader 无关，平台模块桥接 Bukkit/Fabric/Forge/NeoForge API。
- 浏览器前端由有序 fragment 生成 `inner.js`/wrapper 资源；Relay Protocol 2.2 是 5.3.x relay contract。

这里集中命令、权限节点、配置键、数据文件、协议和构建边界等低层参考；日常使用优先阅读对应功能页。

## 故障排除

- 精确默认值以同一构建附带的 `config.yml` 为准。
- 命令可用性以 `/kchat` 帮助和服务器权限为准。

---

← [故障排除](16-troubleshooting.md) · [文档首页](README.md)
