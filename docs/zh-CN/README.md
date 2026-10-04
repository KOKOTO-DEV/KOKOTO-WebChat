# KOKOTO WebChat 文档

从安装开始，再进入实际使用的功能。每个功能页均按 **使用方法 → 设置 / 运维 → 工作原理 → 故障排除** 排列。

WebChat：**用户设置 → 帮助**。KWC 会把内置/用户 Markdown 渲染为正常的 HTML 文档，页面之间的链接也会留在本地 Help 中，因此无需互联网连接即可使用。每个页面的顶部和底部还会提供同语言的在线 GitHub 文档以及英文 Wiki 链接。游戏：`/kchat docs zh`。Wiki：`/kchat wiki`。

如需添加其他语言，请将自动生成的 `plugins/KOKOTO-WebChat/docs/_template/en/` 复制为 `plugins/KOKOTO-WebChat/docs/<locale>/`（例如 `docs/de/`），再翻译其中的 Markdown 文件。服务器自定义翻译优先于内置文档；未提供的语言会回退到内置英文。

1. [安装与首次启动](01-installation.md)
2. [公共聊天](02-public-chat.md)
3. [私信（DM）](03-direct-messages.md)
4. [群聊](04-group-chat.md)
5. [通知与 Web Push](05-notifications.md)
6. [搜索、回复与置顶](06-search-replies-pins.md)
7. [资料、在线状态与屏蔽](07-profiles-presence-blocking.md)
8. [回应与表情](08-reactions-emojis.md)
9. [文件上传与媒体](09-file-uploads.md)
10. [活动](10-events.md)
11. [管理与权限](11-moderation-permissions.md)
12. [Standalone、适配器与 PiP](12-standalone-adapters.md)
13. [Relay 与多服务器](13-relay-multi-server.md)
14. [HTTPS 与 Web 托管](14-https-hosting.md)
15. [升级与迁移](15-upgrades-migration.md)
16. [故障排除](16-troubleshooting.md)
17. [参考](17-reference.md)

---

GitHub: https://github.com/KOKOTO-DEV/KOKOTO-WebChat
