# 回应与表情

[文档首页](README.md)

## 使用方法

- 从消息操作按钮添加回应。
- 表情/回应选择器支持搜索、最近使用和收藏。
- 自定义表情使用规范 token，并可在 Web UI 中显示动画。

### 详细用法

### 自定义表情

```yaml
emoji:
  enabled: true
  show-button: true
  directory: "emojis"
  max-file-size-kb: 512
  max-total-size-mb: 64
  render-size-px: 32
  picker-size-px: 44
  message-token-limit: 12
  token-format: "short"
```

文件布局：

```text
<KWC data dir>/emojis/default/wave.png
<KWC data dir>/emojis/reaction/happy.gif
```

Token：

```text
:default/wave:
:reaction/happy:
:emoji:default/wave:
```

`token-format: short` 插入 `:pack/name:`；`legacy` 插入 `:emoji:pack/name:`。解析时两种格式都接受。

管理员可以在 Web 表情管理器中创建文件夹、**一次选择多个 PNG/JPG/JPEG/GIF/WEBP 并立即上传**、重命名项目以及删除项目。多文件上传按顺序处理，并继续执行已有的逐文件验证、存储额度统计、唯一名称分配、审计日志和 PNG sidecar 生成。重命名文件或表情包后，历史消息中使用旧 token 的表情可能无法继续渲染。

已有与新建的表情包目录名、文件名和 token 都会规范化。保存前会去除不支持的字符与空白；同一表情包内发生名称冲突时追加数字后缀，不同表情包仍可使用相同表情名称。

临时 `/emojis` 获取失败时，浏览器保留上一次成功的 catalog，并使用有上限的指数退避重试。SSE 重新连接成功后会强制同步 catalog；管理员修改 catalog 时，服务器发送 `emoji-catalog` SSE 事件通知其他浏览器刷新。`emoji.message-token-limit: 0` 在重新同步后仍正确表示无限制。

### 21.1 游戏内表情处理

默认：

```yaml
emoji:
  game-link:
    enabled: false
```

此时保留 token，交给 ImageEmojis-Bero 或其他游戏侧渲染器处理。

KWC 转换模式：

```yaml
emoji:
  game-link:
    enabled: true
    mode: "link"
    label-format: ":{id}:"
    max-links-per-message: 4
```

模式：

- `preserve`：保留 token
- `label`：只输出配置的标签
- `link`：输出标签和短图片 URL

### ImageEmojis-Bero 1.9.x

推荐配置：

```yaml
emojisFolder: "/KOKOTO-WebChat/emojis"
templateFormat: ":<emoji>:"
replaceInCommands: true
```

权限：

```text
imageemojis.use
```

`replaceInCommands` 用于 `/kchat reply`、`/kchat dm` 和 `/kchat group` 中的 token 转换。中继环境中所有服务器需要相同 pack 和文件名。

```text
/emojis reload
/emojis update
```

详情请参阅 `08-reactions-emojis.md`。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `emoji`
- `notifications.notify-reactions`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 服务器是表情 ID、元数据、权限和回应状态的权威来源。
- Relay 保留规范 token，而不是浏览器专用标记。

表情反应由消息源服务器授权。自定义 emoji ID/元数据由服务器管理，搜索/收藏属于呈现或账户偏好。

## 故障排除

- 表情缺失：检查目录/权限/文件限制/公共 URL。
- 游戏中显示原始 token：检查游戏侧表情集成。

替换同名表情：管理员删除操作会实际删除原文件及对应的 PNG 文件。图片 URL 包含内容版本，因此即使名称和文件大小相同，只要内容不同就会使用新图片。已打开聊天和反应图片也会随目录更新。部署修正版后请刷新页面。在管理界面之外直接替换文件时，仍需 reload/restart 服务器以刷新目录。

表情较多的文件夹会固定整体滚动高度，仅更新可见行，避免移动端滚动位置突然跳动。

---

← [资料、在线状态与屏蔽](07-profiles-presence-blocking.md) · [文档首页](README.md) · [文件上传与媒体](09-file-uploads.md) →
