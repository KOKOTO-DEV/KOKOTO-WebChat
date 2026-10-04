# Standalone, 어댑터 및 PiP

[문서 홈](README.md)

## 사용 방법

- Standalone 또는 지원되는 지도 어댑터를 사용하며 기능은 공통입니다.
- 데스크톱 Standalone은 DM/그룹 독립창을 사용할 수 있고 PiP는 데스크톱 전용입니다.
- 폰/태블릿은 화면 크기와 관계없이 항상 모바일 single-pane을 사용합니다.

### 상세 사용법

### 운영 방식 선택

### 5.1 BlueMap 애드온

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true

frontend:
  standalone:
    enabled: false
```

Bukkit에서는 KWC가 BlueMap 웹 디렉터리에 자산을 설치하고 `plugins/BlueMap/webapp.conf`를 수정합니다. Fabric/NeoForge 26.1.2/26.2/26.3 및 Forge 26.1.2/26.2/26.3에서 BlueMap 5.21+ 모드를 사용할 때는 BlueMapAPI 2.8.0으로 설정된 web root를 얻고 script/style을 등록하므로 `webapp.conf`를 수정하지 않습니다. BlueMap 연동이 활성 상태라면 `/kchat reload`가 `bluemap reload light`를 자동 요청하고, 다음 BlueMap API `onEnable`에서 새 KWC 설정으로 다시 등록합니다.

### 5.2 Pl3xMap 지도 내장 모드

Pl3xMap이 설치된 Bukkit/Paper 계열 또는 Fabric 서버에서는 다음처럼 켭니다.

```yaml
adapters:
  pl3xmap:
    enabled: true
    api-base-url: ""
```

KWC는 현재 Pl3xMap `config.yml`의 `settings.web-directory.path`를 읽고(`settings.yml`은 구형/포크용 fallback), Pl3xMap 웹루트 안에 KWC 전용 `kokoto-web-chat` 자산과 `index.html`의 KWC 마커 블록만 관리합니다. Pl3xMap이 웹 파일을 다시 생성한 경우 `/kchat reload`로 다시 삽입할 수 있습니다. 현재 Pl3xMap 26.2 배포 대상은 Bukkit/Paper 계열과 Fabric/Quilt이며 NeoForge는 아닙니다. 직접 HTTP에서는 `api-base-url: ""`이면 KWC `:8899/api`를 자동 사용하며, 공유기 NAT가 외부 KWC 포트를 바꾸면 실제 공개 API URL을 직접 지정합니다.


### 5.3 LiveAtlas 지도 내장 모드

LiveAtlas는 Dynmap, squaremap, Pl3xMap, Overviewer 또는 여러 서버를 표시할 수 있는 정적 프론트엔드입니다. Bukkit/Fabric/NeoForge/Forge에서 다음처럼 켭니다.

```yaml
adapters:
  liveatlas:
    enabled: true
    api-base-url: ""
    web-root: ""
```

`web-root`를 비우면 `window.liveAtlasConfig` 같은 LiveAtlas 표식이 있는 `index.html`만 자동 인식합니다. Caddy/nginx가 별도 디렉터리의 LiveAtlas를 서비스하면 서버에서 볼 수 있는 공유/마운트 경로를 `web-root`에 지정합니다. KWC는 `kokoto-web-chat/`과 표시된 index 블록만 관리하며, LiveAtlas 파일을 교체한 뒤 `/kchat reload`로 다시 삽입할 수 있습니다. 같은 실제 웹루트에 LiveAtlas adapter와 backend 전용 adapter를 동시에 지정하지 않습니다.

### 5.4 uNmINeD 정적 웹 내보내기

uNmINeD는 Minecraft 서버 안에서 동작하는 플러그인이 아니라 자체 완결된 정적 웹 지도를 생성합니다. 먼저 지도를 내보낸 뒤 KWC가 그 디렉터리를 보게 합니다.

```yaml
adapters:
  unmined:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/unmined"
```

현재 uNmINeD 내보내기는 `index.html`을 사용하고 구형 내보내기는 `unmined.index.html`일 수 있습니다. KWC는 어느 파일이든 uNmINeD 표식을 확인한 경우에만 수정하고, `kokoto-web-chat/`과 표시된 블록만 관리하며 지도 타일/라이브러리 파일은 건드리지 않습니다. uNmINeD로 다시 내보내면 HTML 또는 KWC 전용 디렉터리가 교체될 수 있으므로 이후 `/kchat reload`를 실행합니다. 다른 호스트에서 서비스한다면 Minecraft 서버가 수정할 수 있도록 내보내기 디렉터리를 공유/마운트해야 합니다.

### 5.5 Minecraft Overviewer 정적 웹 지도

Minecraft Overviewer는 설정된 `outputdir`에 Leaflet 기반 정적 웹 지도를 렌더링합니다. 먼저 지도를 생성한 뒤 KWC가 그 디렉터리를 보게 합니다.

```yaml
adapters:
  overviewer:
    enabled: true
    api-base-url: ""
    web-root: "/srv/www/overviewer"
```

KWC는 Overviewer 전용 생성 표식/파일을 확인한 `index.html`만 수정하고, 자체 `kokoto-web-chat/` 디렉터리와 마커 블록만 관리하며 Overviewer 타일/설정/Leaflet 파일은 건드리지 않습니다. 이후 Overviewer 렌더 또는 `--update-web-assets`가 HTML을 다시 만들 수 있으므로 `/kchat reload`를 실행합니다. 다른 호스트에서 렌더/서비스한다면 Minecraft 서버가 수정할 수 있도록 출력 디렉터리를 공유/마운트해야 합니다. 자체 지속형 템플릿을 관리한다면 Overviewer의 `customwebassets` 옵션을 별도로 사용할 수 있습니다.

### 5.6 standalone 전용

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

직접 HTTP 예시:

```text
http://server.example.com:8899/
```

### 5.7 두 형태 동시 사용

BlueMap 안의 패널과 standalone 페이지는 같은 계정, 기록, 알림 및 설정을 공유합니다.

```yaml
adapters:
  bluemap:
    auto-install: true
    auto-patch-webapp-conf: true

frontend:
  standalone:
    enabled: true
```

### PWA와 PIP

standalone 앱 이름:

```yaml
frontend:
  standalone:
    app-name: "Web Chat"
    app-short-name: "Web Chat"
```

홈 화면 설치 후 이름을 변경했다면 웹앱을 다시 설치해야 반영될 수 있습니다.

Picture-in-Picture:

```yaml
ui:
  picture-in-picture:
    enabled: false
```

브라우저가 PIP를 지원해야 하며 창의 외부 제어는 브라우저와 운영체제가 담당합니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `frontend`
- `adapters`
- `ui.picture-in-picture`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 모든 표시 방식은 같은 채팅 상태를 공유하며 모드별 코드는 실제 host/window capability 차이에만 사용합니다.
- 모바일 임베디드에서는 키보드 포커스 시 사용자가 조절한 프레임 크기를 유지하고 필요한 만큼만 이동/축소한 뒤 이전 geometry를 정확히 복원합니다.

모든 표시 방식은 같은 core API/상태를 사용합니다. Adapter/Standalone/PiP 차이는 실제 호스트 능력에 따른 표시 차이만 가져야 합니다. 스마트폰/태블릿은 항상 모바일 single-pane 경로를 사용하고 모바일 PiP/데스크톱 private multi-window는 사용하지 않습니다.

## 문제 해결

- 어댑터는 열리는데 API가 실패하면 API base URL/프록시 경로를 확인하세요.
- 모바일 geometry 문제는 모드별 CSS를 추가하기 전에 저장 frame rect, visible viewport, focus 경로를 확인하세요.

---

← [관리 및 권한](11-moderation-permissions.md) · [문서 홈](README.md) · [Relay 및 다중 서버](13-relay-multi-server.md) →
