# Standalone、适配器与 PiP

[文档首页](README.md)

## 使用方法

- 使用 Standalone 或受支持的地图适配器，功能逻辑保持一致。
- 桌面 Standalone 可使用独立 DM/群聊窗口，PiP 仅桌面支持。
- 手机/平板无论 viewport 大小都使用移动端 single-pane。

### 详细用法

### 部署模式

### 5.1 BlueMap 插件面板

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true
frontend:
  standalone:
    enabled: false
```

在 Bukkit 上，KWC 更新 BlueMap web directory 与 `webapp.conf`。在 Fabric/NeoForge + BlueMap 5.21+ 环境中，KWC 使用 BlueMapAPI 2.8.0 获取 web root 并通过 API 注册 script/style，不修改 `webapp.conf`。启用 BlueMap 集成时，`/kchat reload` 会自动请求 `bluemap reload light`，随后在 BlueMap API 的下一次 `onEnable` 中按新 KWC 配置重新注册。

### 5.2 Pl3xMap 内嵌模式

在安装了 Pl3xMap 的 Bukkit/Paper 系或 Fabric 服务器上：

```yaml
adapters:
  pl3xmap:
    enabled: true
    api-base-url: ""
```

KWC 会读取当前 Pl3xMap `config.yml` 中的 `settings.web-directory.path`（`settings.yml` 仅作为旧版/分支 fallback），只管理 Pl3xMap Web 根目录里的 KWC 专用 `kokoto-web-chat` 资源与 `index.html` 的 KWC 标记区块。Pl3xMap 重新生成网页文件后，可执行 `/kchat reload` 重新检查。当前 Pl3xMap 26.2 发布目标是 Bukkit/Paper 系和 Fabric/Quilt，不包含 NeoForge。直接 HTTP 下，空 `api-base-url` 会使用 KWC `:8899/api`；如果 NAT 改变了外部 KWC 端口，请显式填写实际公开 API URL。

### 5.3 LiveAtlas 内嵌模式

LiveAtlas 是可显示 Dynmap、squaremap、Pl3xMap、Overviewer 或多个服务器的静态前端。在 Bukkit/Fabric/NeoForge/Forge 上可这样启用：

```yaml
adapters:
  liveatlas:
    enabled: true
    api-base-url: ""
    web-root: ""
```

`web-root` 为空时，只自动识别 `index.html` 中包含 `window.liveAtlasConfig` 等 LiveAtlas 标记的目录。若 Caddy/nginx 从独立目录提供 LiveAtlas，请把服务器可见的共享/挂载路径填入 `web-root`。KWC 只管理 `kokoto-web-chat/` 与带标记的 index 区块。LiveAtlas 文件更新后执行 `/kchat reload` 即可重新插入。同一个实际 Web 根目录不要同时指定 LiveAtlas 与后端专用 KWC adapter。

### 5.4 uNmINeD 静态 Web 导出

uNmINeD 不是运行在 Minecraft 服务器中的插件，而是生成自包含的静态 Web 地图。先导出地图，再让 KWC 指向该目录：

```yaml
adapters:
  unmined:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/unmined"
```

当前 uNmINeD 导出使用 `index.html`，旧版可能使用 `unmined.index.html`。KWC 只会在确认 uNmINeD 标记后修改对应文件，仅管理 `kokoto-web-chat/` 与带标记的区块，不会改动地图 tile 或库文件。再次用 uNmINeD 导出可能替换 HTML 或 KWC 专用目录，因此导出后执行 `/kchat reload`。若地图由另一台主机提供，必须把导出目录共享/挂载给 Minecraft 服务器以便修改。

### 5.5 Minecraft Overviewer 静态 Web 地图

Minecraft Overviewer 会把基于 Leaflet 的静态 Web 地图渲染到配置的 `outputdir`。先生成地图，再让 KWC 指向该目录：

```yaml
adapters:
  overviewer:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/overviewer"
```

KWC 只会修改能确认 Overviewer 专用生成标记/资源的 `index.html`，仅管理自身 `kokoto-web-chat/` 目录和标记区块，不会改动 Overviewer 地图 tile、配置或 Leaflet 资源。之后 Overviewer 渲染或 `--update-web-assets` 可能重新生成 HTML，因此应执行 `/kchat reload`。若在其他主机渲染/提供地图，必须把输出目录共享/挂载给 Minecraft 服务器以便修改。若自行维护长期自定义模板，也可以独立使用 Overviewer 的 `customwebassets` 选项。

### 5.6 仅 standalone

```yaml
adapters:
  bluemap:
    auto-install: false
    auto-patch-webapp-conf: false
frontend:
  standalone:
    enabled: true
    path: "/"
```

```text
http://server.example.com:8899/
```

### 5.7 两种模式同时使用

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true
frontend:
  standalone:
    enabled: true
```

两个页面共享账号、历史、通知和服务端配置。

### PWA 与画中画

standalone 应用名称：

```yaml
frontend:
  standalone:
    app-name: "Web Chat"
    app-short-name: "Web Chat"
```

已经安装到主屏幕的应用，在名称变化后可能需要重新安装。

画中画：

```yaml
ui:
  picture-in-picture:
    enabled: false
```

需要浏览器和操作系统支持。外部窗口控制由浏览器/操作系统管理。

## 设置 / 运维

与此功能最直接相关的主要配置区域如下：

- `frontend`
- `adapters`
- `ui.picture-in-picture`

可实时修改的值使用 Web Admin Settings，启动/部署相关值使用 `config.yml`。隐藏 UI 不能替代服务器端权限校验。

## 工作原理

- 所有展示模式共享规范聊天状态，展示专用代码只用于真实 host/window capability 差异。
- 移动端嵌入模式键盘 focus 时保留用户调整后的 frame，只做必要移动/缩小，失焦后精确恢复原 geometry。

所有呈现方式使用相同 core API/状态。手机和平板始终走 mobile single-pane，不启用移动 PiP 或桌面私聊多窗口。

## 故障排除

- 适配器加载但 API 失败：检查 API base URL/代理路径。
- 移动端 geometry 问题应先检查保存 frame rect、visible viewport 和 focus 路径，再考虑模式专用 CSS。

---

← [管理与权限](11-moderation-permissions.md) · [文档首页](README.md) · [Relay 与多服务器](13-relay-multi-server.md) →
