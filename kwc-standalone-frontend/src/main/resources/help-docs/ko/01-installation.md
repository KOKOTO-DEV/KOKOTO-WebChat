# 설치 및 첫 실행

[문서 홈](README.md)

## 사용 방법

- Minecraft loader/platform에 맞는 빌드를 설치한 뒤 서버를 한 번 실행해 KWC 파일을 생성합니다.
- `config.yml`을 검토하고 Standalone 및/또는 지도 어댑터를 선택한 뒤 네트워크/인증 설정이 준비되면 `enabled: true`로 바꿉니다.
- 웹 페이지를 열어 KWC 계정을 연결하거나 로그인합니다.

### 상세 사용법

### 플러그인 개요

KOKOTO WebChat은 Minecraft 서버의 게임 채팅을 웹 브라우저에 연결하는 서버측 웹 채팅입니다. 5.3.3는 Bukkit/Paper/Spigot과 Fabric 1.18.2~26.3, NeoForge 1.20.2~26.3, Forge 1.18.2~26.3 exact-target 빌드를 제공합니다.

지원 형태:

- BlueMap 지도 안에 포함되는 채팅 애드온
- BlueMap 없이 사용하는 standalone 채팅 페이지
- BlueMap 애드온과 standalone 페이지 동시 운영
- 게임 ↔ 웹 공개 채팅
- 저장형 1:1 DM과 그룹 채팅
- DiscordSRV 연동
- 여러 Minecraft 서버 사이의 공개 채팅 릴레이

기본 HTTP 포트는 `8899`, API 기본 경로는 `/api`, standalone 내부 기본 경로는 `/`이며 기본 리버스 프록시에서는 `/chat`으로 공개됩니다.

### 요구사항과 권장 환경

필수:

- 지원 서버 플랫폼: Bukkit/Paper/Spigot **1.18~26.3**, Fabric exact-target **1.18.2~26.3**, NeoForge exact-target **1.20.2~26.3**, 또는 Forge exact-target **1.18.2~26.3**
- 해당 Minecraft/서버 버전이 요구하는 Java. Bukkit 산출물은 Java 17 대상입니다. Fabric/NeoForge/Forge exact-target 빌드 스크립트는 대상 Minecraft 버전에 맞춰 JDK 17/21/25를 선택하며, 26.x는 Java 25를 사용합니다.
- Bukkit 계열은 `plugins/`, Fabric/NeoForge/Forge는 `mods/`에 플랫폼 JAR을 넣을 수 있는 서버 관리 권한

선택:

- BlueMap: 지도 안에 채팅 패널을 표시할 때
- DiscordSRV: Discord 채널과 채팅을 연동할 때
- ImageEmojis-Bero 1.9.x: 게임에서 KWC 이모지 토큰을 실제 이모지 glyph로 표시할 때
- Caddy 또는 Nginx: 공개 HTTPS 운영 시

공개 서버에서는 플러그인의 HTTP 포트 `8899`를 인터넷에 직접 공개하지 말고 `127.0.0.1:8899`로 제한한 뒤 HTTPS 리버스 프록시를 사용하는 구성을 권장합니다.

### 설치와 최초 활성화

1. Bukkit/Paper/Spigot은 해당 JAR을 `plugins/`에, Fabric/NeoForge/Forge는 해당 플랫폼 JAR을 `mods/`에 넣습니다.
2. 서버를 한 번 시작합니다.
3. `<KWC data dir>/config.yml`을 확인합니다. `<KWC data dir>`는 Bukkit 계열에서 `plugins/KOKOTO-WebChat`, Fabric/NeoForge/Forge에서 `config/KOKOTO-WebChat`입니다.
4. 새 설정의 `enabled` 기본값은 `false`입니다.
5. URL, 저장 방식, 보관 기간, 인증, 업로드 제한을 확인합니다.
6. 사용할 기능을 설정한 뒤 `enabled: true`로 변경합니다.
7. 서버를 재시작하거나 `/kchat reload`를 실행합니다.

기본 안전 설정:

```yaml
config-version: "5.3.0"
release-version: "5.3.3"
enabled: false
```

`enabled: false`일 때는 웹 서버, 채팅 전달, 정리 작업이 시작되지 않습니다. 설정을 다시 읽기 위한 `/kchat reload`는 관리자에게 계속 허용됩니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `enabled`
- `update-check`
- `http`
- `frontend`
- `adapters`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- KWC Core가 채팅/인증/저장 정책을 담당하고 platform module이 Minecraft API를 연결하며 adapter가 공통 브라우저 클라이언트를 배포합니다.
- Standalone과 모든 지도 어댑터는 같은 API/상태 모델을 사용합니다.

KWC는 로더/플랫폼 코드, 로더 비종속 core, 생성형 WebChat 프런트엔드, 선택형 지도 어댑터와 Standalone 호스팅을 분리합니다. 브라우저 채팅은 HTTP API와 SSE를 사용하고, 선택적으로 Relay가 서버 간 트래픽에 서명해 전달합니다.

## 문제 해결

- 시작 실패: Java/MC/loader 대상, 포트 충돌, config parse 오류를 확인하세요.
- 페이지는 열리는데 채팅이 안 되면 API base URL, HTTPS/CORS, `/api/config`를 확인하세요.

---

[문서 홈](README.md) · [공개채팅](02-public-chat.md) →
