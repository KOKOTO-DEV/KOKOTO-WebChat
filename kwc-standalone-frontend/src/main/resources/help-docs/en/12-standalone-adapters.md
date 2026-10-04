# Standalone, Adapters & PiP

[Documentation home](README.md)

## How to use

- Use Standalone or a supported map adapter; both expose the same KWC features.
- Desktop Standalone can use independent DM/group windows. PiP is desktop-only.
- Phones/tablets always use mobile single-pane behavior regardless of viewport size.

### More detail

### Choose a Deployment Mode

### 5.1 BlueMap Addon

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true

frontend:
  standalone:
    enabled: false
```

On Bukkit, KWC installs web assets under the BlueMap web directory and updates `plugins/BlueMap/webapp.conf`. On Fabric/NeoForge 26.1.2/26.2/26.3, and on Forge 26.1.2/26.2/26.3 with BlueMap 5.21+, KWC uses BlueMapAPI 2.8.0 to get the configured web root and register its scripts/styles; no `webapp.conf` patch is used. `/kchat reload` requests `bluemap reload light` automatically when BlueMap integration is active, and BlueMap's next API `onEnable` callback re-registers KWC with the new settings.

### 5.2 Pl3xMap embedded mode

On Bukkit/Paper-family or Fabric servers with Pl3xMap installed:

```yaml
adapters:
  pl3xmap:
    enabled: true
    api-base-url: ""
```

KWC reads `settings.web-directory.path` from Pl3xMap's current `config.yml` (with `settings.yml` accepted only as a legacy/fork fallback), installs only its own `kokoto-web-chat` assets, and maintains a marked KWC block in Pl3xMap `index.html`. `/kchat reload` re-checks the web files if Pl3xMap regenerates them. Current Pl3xMap 26.2 releases target Bukkit/Paper-family and Fabric/Quilt, not NeoForge. For direct HTTP, the normal empty `api-base-url` uses KWC `:8899/api`; if NAT changes the public KWC port, specify the actual public API URL.


### 5.3 LiveAtlas embedded mode

LiveAtlas is a static frontend that can display Dynmap, squaremap, Pl3xMap, Overviewer, or multiple servers. On Bukkit, Fabric, NeoForge, or Forge:

```yaml
adapters:
  liveatlas:
    enabled: true
    api-base-url: ""
    web-root: ""
```

With an empty `web-root`, KWC accepts only detected `index.html` files that contain LiveAtlas markers such as `window.liveAtlasConfig`. If Caddy/nginx serves LiveAtlas from a separate directory, set `web-root` to the server-visible shared/mounted directory. KWC owns only `kokoto-web-chat/` and its marked index block. After replacing LiveAtlas files, run `/kchat reload`. Do not point both the LiveAtlas adapter and a backend-specific adapter at the same physical web root.

### 5.4 uNmINeD static web export

uNmINeD exports a self-contained static web map rather than running inside the Minecraft server. Export the map first, then point KWC at that directory:

```yaml
adapters:
  unmined:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/unmined"
```

Current uNmINeD exports use `index.html`; older exports may use `unmined.index.html`. KWC checks for uNmINeD markers before patching either file, installs only its own `kokoto-web-chat/` directory and marked block, and leaves map tiles/library files untouched. Because a later uNmINeD export can replace the HTML or KWC-owned directory, run `/kchat reload` after re-exporting. If the map is on another host, the export directory must be shared/mounted so the Minecraft server can modify it.

### 5.5 Minecraft Overviewer static web map

Minecraft Overviewer renders a static Leaflet-based web map into its configured `outputdir`. Render the map first, then point KWC at that directory:

```yaml
adapters:
  overviewer:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/overviewer"
```

KWC requires Overviewer-specific generated markers/assets before patching `index.html`, writes only its own `kokoto-web-chat/` directory and marked block, and leaves Overviewer tiles/configuration/Leaflet assets untouched. A later Overviewer render or `--update-web-assets` may recreate the HTML, so run `/kchat reload` afterward. If Overviewer is rendered on another host, the output directory must be shared/mounted so the Minecraft server can modify it. Overviewer's `customwebassets` option can be used independently when you maintain a persistent custom template.

### 5.6 Standalone Only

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

Direct HTTP example:

```text
http://server.example.com:8899/
```

### 5.7 Embedded and Standalone Together

The embedded panel and standalone page share the same accounts, history, notifications, and server-side settings.

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true

frontend:
  standalone:
    enabled: true
```

### PWA and Picture-in-Picture

Standalone app naming:

```yaml
frontend:
  standalone:
    app-name: "Web Chat"
    app-short-name: "Web Chat"
```

A previously installed Home Screen app may need to be reinstalled after a name change.

Picture-in-Picture:

```yaml
ui:
  picture-in-picture:
    enabled: false
```

Browser and operating-system support is required. External window controls are owned by the browser/OS.

## Settings / operation

The most relevant top-level configuration areas are:

- `frontend`
- `adapters`
- `ui.picture-in-picture`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

- All presentations share canonical chat state; presentation-specific code is only for real host/window capabilities.
- On mobile embedded adapters, keyboard focus preserves the user-resized frame and only moves/shrinks it enough to remain visible, then restores the exact prior geometry.

All presentations consume the same core APIs/state. Adapter/Standalone/PiP differences are presentation capabilities only. Smartphones/tablets always use the mobile single-pane path; mobile does not use PiP or desktop private multi-window.

## Troubleshooting

- Adapter loads but API fails: check API base URL/proxy path.
- Mobile geometry problems: inspect saved frame rect, visible viewport and focus path before adding mode-specific CSS.

---

← [Moderation & Permissions](11-moderation-permissions.md) · [Documentation home](README.md) · [Relay & Multi-Server](13-relay-multi-server.md) →
