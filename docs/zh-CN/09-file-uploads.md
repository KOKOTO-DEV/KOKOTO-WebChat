# 文件上传与媒体

> **功能位置：** 输入框 → 附件 / 拖放

[文档首页](README.md)

## 使用方法

- 通过上传按钮、拖放或支持的剪贴板粘贴附件。
- 公共聊天、DM、群聊输入区在服务器限制内都支持多文件。
- 图片/视频/音频可按设置显示预览。

### 详细用法

### 文件和剪贴板上传

```yaml
upload:
  enabled: true
  allow-guest-upload: false
  allow-user-upload: true
  allow-moderator-upload: true
  allow-admin-upload: true
  cooldown-seconds: 5
  max-uploads-per-minute: 4
  max-file-size-mb: 20
  max-total-size-mb: 0
  max-files-per-message: 3
  directory: "uploads"
  retention-days: 5
  clipboard-upload-enabled: true
  clipboard-upload-send-mode: "insert"
```

默认支持 PNG/JPG/JPEG/GIF/WEBP、MP4/WEBM、MP3/M4A/OGG/WAV/FLAC。

`max-total-size-mb: 0` 表示不限总量。剪贴板模式为 `insert` 或 `send`。

在 **Standalone 桌面多窗口模式**中，每个已分离的 DM/群聊会话窗口也都是独立的拖放上传目标。把文件拖到子窗口后，KWC 会先激活对应的 DM 线程/群聊房间，再把上传 URL 插入该会话的输入框；原来的 DM/群聊列表父窗口仍然可以作为拖放目标。嵌入式地图适配器页面不作为受支持的多窗口部署模式进行说明。

使用 `filename-mode: original` 时会保留清理后的 Unicode 原文件名，但连续空白会转换为 `-`，例如 `My Screenshot 01.png` 会变成 `My-Screenshot-01.png`。剪贴板上传仍会优先采用 `clipboardData.files` 提供的长文件名。当 Windows/Chromium 的其他剪贴板条目返回 `202608~1.JPG` 这类 DOS 8.3 别名时，只要能够取得长文件名，KWC 就会使用原来的长文件名。如果浏览器只公开 8.3 别名，则不会把这个误导性的别名当作原文件名保存，而会改用 `clipboard-...` 形式的文件名。

### 媒体与链接预览

上传媒体预览：

```yaml
upload:
  preview-images: true
  preview-videos: true
  preview-audio: true
```

YouTube：

```yaml
preview:
  youtube-embed-enabled: true
  youtube-click-to-load: true
  youtube-nocookie: true
  youtube-max-embeds-per-message: 1
```

YouTube Shorts 走普通 YouTube 预览流程，但使用竖屏布局。`ui.image-preview-max-per-message` 限制单条消息的图片预览数量。`ui.image-preview-max-height` 是显式的像素高度上限；设为 `0` 只会取消该显式上限，基于聊天视口的安全高度限制仍然存在。Google Drive 图片预览可通过 `ui.google-drive-image-preview` 启用，并用 `ui.google-drive-preview-mode` 选择模式。

TikTok 与 X：

```yaml
preview:
  social-embeds:
    enabled: true
    click-to-load: true
    max-embeds-per-message: 2
    tiktok:
      enabled: false
    x:
      enabled: false
      theme: "auto"
      dnt: true
```

外部嵌入会让浏览器向第三方服务发起请求。公网服务器除非明确接受自动加载，否则建议保持 `click-to-load: true`。

Discord CDN 缓存：

```yaml
preview:
  external-media-cache-enabled: true
  cache-discord-cdn: true
  external-media-cache-retention-days: 5
```

用于保留会过期的 Discord 附件 URL 的预览。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `upload`
- `preview`
- `moderation`
- `content-filter`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- `upload.retention-days` 是实际保留期限；即使普通消息仍在引用，超过期限的上传也会删除。除启动和上传时清理外，长期运行期间也会定期清理。
- `pinned.preserve-uploads: true` 时，公开/群组置顶消息引用的附件不参与按时间清理。
- 即使使用 `filename-mode: original`，连续空白也会归一化为 `-`。

- 上传由服务器管理，消息保存受管文件引用。

文件保存前由服务器检查大小、类型和文件名。媒体预览只影响显示，不会改变上传授权。

## 故障排除

- 媒体 404：检查代理路径和 `upload.public-base-url`。
- 拖放只在某个窗口生效：检查该 compose surface 的 drop handler。

---

← [回应与表情](08-reactions-emojis.md) · [文档首页](README.md) · [活动](10-events.md) →
