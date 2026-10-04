# Standalone・アダプター・PiP

[ドキュメントホーム](README.md)

## 使い方

- Standalone または対応 map adapter を使い、機能は共通です。
- desktop Standalone は DM/group independent window、PiP は desktop only です。
- phone/tablet は viewport size に関係なく mobile single-pane を使います。

### 詳しい使い方

### 配布モード

### 5.1 BlueMap addon

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true
frontend:
  standalone:
    enabled: false
```

Bukkit では KWC が BlueMap の web directory と `webapp.conf` を更新します。Fabric/NeoForge および Forge 26.1.2/26.2/26.3 + BlueMap 5.21+ では BlueMapAPI 2.8.0 から web root を取得し、script/style を API 登録するため `webapp.conf` は変更しません。BlueMap 連携が有効な場合、`/kchat reload` は `bluemap reload light` を自動要求し、次の BlueMap API `onEnable` で新しい KWC 設定を再登録します。

### 5.2 Pl3xMap 埋め込みモード

Pl3xMap を導入した Bukkit/Paper 系または Fabric サーバーでは次のように有効化します。

```yaml
adapters:
  pl3xmap:
    enabled: true
    api-base-url: ""
```

KWC は現在の Pl3xMap `config.yml` にある `settings.web-directory.path` を読み取り（`settings.yml` は旧版/フォーク向け fallback のみ）、Pl3xMap web root 内の KWC 専用 `kokoto-web-chat` asset と `index.html` の KWC marker block だけを管理します。Pl3xMap が Web file を再生成した場合は `/kchat reload` で再確認できます。現在の Pl3xMap 26.2 は Bukkit/Paper 系および Fabric/Quilt 向けで、NeoForge 向けではありません。direct HTTP では空の `api-base-url` が KWC `:8899/api` を使用し、NAT で外部 KWC port が変わる場合は実際の公開 API URL を指定します。

### 5.3 LiveAtlas 埋め込みモード

LiveAtlas は Dynmap、squaremap、Pl3xMap、Overviewer、または複数 server を表示できる static frontend です。Bukkit/Fabric/NeoForge/Forge では次のように有効化します。

```yaml
adapters:
  liveatlas:
    enabled: true
    api-base-url: ""
    web-root: ""
```

`web-root` が空の場合、`window.liveAtlasConfig` などの LiveAtlas marker を含む `index.html` だけを自動認識します。Caddy/nginx の別 directory から配信する場合は、server から見える共有/マウント済み path を `web-root` に指定します。KWC が管理するのは `kokoto-web-chat/` と marker block のみです。LiveAtlas file 更新後は `/kchat reload` を実行してください。同じ物理 web root に LiveAtlas adapter と backend 固有 adapter を同時指定しないでください。

### 5.4 uNmINeD static Web export

uNmINeD は Minecraft server 内で動く plugin ではなく、自己完結した static Web map を生成します。先に map を export し、その directory を KWC に指定します。

```yaml
adapters:
  unmined:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/unmined"
```

現在の uNmINeD export は `index.html`、旧 export は `unmined.index.html` の場合があります。KWC は uNmINeD marker を確認した file だけを patch し、`kokoto-web-chat/` と marker block だけを管理して map tile/library file は変更しません。uNmINeD で再 export すると HTML または KWC 所有 directory が置き換わる場合があるため、その後 `/kchat reload` を実行します。別 host で配信する場合は Minecraft server から変更できるよう export directory を共有/マウントしてください。

### 5.5 Minecraft Overviewer static Web map

Minecraft Overviewer は設定した `outputdir` に Leaflet ベースの static Web map を render します。先に map を生成し、その directory を KWC に指定します。

```yaml
adapters:
  overviewer:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/overviewer"
```

KWC は Overviewer 固有の生成 marker/asset を確認できる `index.html` だけを patch し、独自の `kokoto-web-chat/` directory と marker block だけを管理して Overviewer tile/config/Leaflet asset は変更しません。後の Overviewer render または `--update-web-assets` で HTML が再生成される場合があるため、その後 `/kchat reload` を実行します。別 host で render/配信する場合は Minecraft server から変更できるよう output directory を共有/マウントしてください。独自の persistent template を管理する場合は Overviewer の `customwebassets` option を別途利用できます。

### 5.6 standalone のみ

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

### 5.7 両方を使用

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true
frontend:
  standalone:
    enabled: true
```

アカウント、履歴、通知、サーバー設定は共有されます。

### PWA と Picture-in-Picture

standalone app 名:

```yaml
frontend:
  standalone:
    app-name: "Web Chat"
    app-short-name: "Web Chat"
```

既に Home Screen にインストールした app は、名前を変更した後に再インストールが必要になる場合があります。

Picture-in-Picture:

```yaml
ui:
  picture-in-picture:
    enabled: false
```

browser/OS 側の対応が必要です。外部 window の control は browser/OS が管理します。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `frontend`
- `adapters`
- `ui.picture-in-picture`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- 全 presentation は canonical state を共有し、presentation-specific code は実 host/window capability 差だけに使います。
- mobile embedded は keyboard focus 中に user-resized frame を維持し、必要分だけ移動/縮小して blur 後に元 geometry を復元します。

各表示方式は同じ core API/状態を使います。モバイル端末は画面サイズに関係なく mobile single-pane を使い、モバイル PiP/desktop private multi-window は使いません。

## トラブルシューティング

- adapter は開くが API failure の場合は API base URL/proxy path を確認します。
- mobile geometry は mode-specific CSS より先に saved frame rect、visible viewport、focus path を確認します。

---

← [モデレーションと権限](11-moderation-permissions.md) · [ドキュメントホーム](README.md) · [Relay とマルチサーバー](13-relay-multi-server.md) →
