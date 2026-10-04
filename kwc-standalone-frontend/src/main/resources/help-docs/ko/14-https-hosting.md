# HTTPS 및 웹 호스팅

[문서 홈](README.md)

## 사용 방법

- 외부 공개는 Caddy/Nginx 등 신뢰 가능한 reverse proxy를 통해 HTTPS로 배포하세요.
- 직접 HTTP는 신뢰 가능한 로컬 테스트 용도로만 사용하세요.
- Standalone/API 경로를 public prefix와 일관되게 유지하세요.

### 상세 사용법

### HTTP, HTTPS와 공개 URL

### 6.1 직접 HTTP

테스트 또는 개인망에서만 권장합니다.

```yaml
http:
  host: "0.0.0.0"
  port: 8899
  path-prefix: "/api"
  cors-origin: "*"

adapters:
  bluemap:
    api-base-url: ""
```

### 6.2 같은 도메인의 HTTPS 리버스 프록시

```yaml
http:
  host: "127.0.0.1"
  port: 8899
  path-prefix: "/api"
  public-prefix: "/chat"
  cors-origin: "https://map.example.com"
  trusted-proxies:
    - "127.0.0.1"
    - "::1"

frontend:
  standalone:
    enabled: true
    path: "/"
    api-base-url: ""

adapters:
  bluemap:
    enabled: true
    api-base-url: ""
```

공개 경로 예시:

```text
https://map.example.com/          BlueMap
https://map.example.com/chat/api  KWC API
https://map.example.com/chat standalone 페이지
```

`frontend.standalone.api-base-url`, `upload.public-base-url`, `emoji.public-base-url`은 보통 비워둡니다. 비어 있으면 활성 API 기본 주소를 자동으로 사용합니다.

#### 반대 배치: standalone은 `/`, BlueMap은 `/chat/`

기본 배치와 반대로 사용할 수도 있습니다. 내부 standalone 경로는 계속 `/`로 두고 `http.public-prefix: ""`로 설정한 뒤, `/chat/`만 prefix를 제거해서 BlueMap으로 보내고 나머지 경로는 KWC로 보냅니다.

```yaml
http:
  host: "127.0.0.1"
  port: 8899
  path-prefix: "/api"
  public-prefix: ""

frontend:
  standalone:
    enabled: true
    path: "/"
    api-base-url: ""

adapters:
  bluemap:
    enabled: true
    api-base-url: ""
```

공개 경로는 다음과 같습니다.

```text
https://map.example.com/       KWC standalone
https://map.example.com/api    KWC API
https://map.example.com/chat/  BlueMap
```

`frontend.standalone.path`를 `/chat`으로 바꾸지 않습니다. 외부 배치는 리버스 프록시와 `http.public-prefix`가 결정합니다.


### 6.3 프록시 IP 신뢰

`X-Forwarded-For`는 `http.trusted-proxies`에 등록된 직접 접속 프록시에서 온 경우만 신뢰합니다. 직접 HTTP 구성에서는 목록을 비워두세요.

문제 확인용:

```yaml
http:
  log-client-ip-resolution: true
```

이 옵션은 실제 클라이언트 IP 확인이 끝나면 다시 꺼야 합니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `http`
- `frontend.public-url`
- `http.trusted-proxies`
- `web-push.subject`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 명시 override가 없으면 KWC가 frontend/upload/emoji가 공유하는 정규 public API base를 계산합니다.
- trusted proxy는 보안/속도 제한에서 사용할 실제 client IP 결정에 영향을 줍니다.

KWC가 HTTP를 직접 제공하고 Caddy/Nginx가 TLS를 종료할 수 있습니다. 공개 URL, 신뢰할 forwarded client IP, SSE 프록시 동작, same-origin 경로가 브라우저 안정성과 Web Push 가능 여부를 결정합니다.

## 문제 해결

- 흔한 문제는 `/chat/api` 중복, 잘못된 CORS, SSE proxy buffering, 임의 `X-Forwarded-For` 신뢰입니다.
- Web Push는 secure context가 필요합니다.

---

← [Relay 및 다중 서버](13-relay-multi-server.md) · [문서 홈](README.md) · [업데이트 및 마이그레이션](15-upgrades-migration.md) →
