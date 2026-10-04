# Relay 및 다중 서버

[문서 홈](README.md)

## 사용 방법

- Relay는 여러 KWC 서버를 연결해 선택된 채팅/이벤트 데이터를 전달합니다.
- 지원되는 기능은 Relay 전체 또는 로컬 범위를 선택할 수 있습니다.
- 원격 사용자는 원본 서버 식별을 유지해 같은 이름 사용자가 합쳐지지 않습니다.

### 상세 사용법

### 여러 서버 릴레이

KOKOTO WebChat 5.3.3는 Relay v2 신뢰/암호화 모델을 유지하는 **Relay Protocol 2.2**를 사용합니다. public chat, cross-server 1:1 DM/read/delete/reaction/typing, 타 서버 이벤트 조회/참가, 원격 공개 프로필 조회를 2.x capability로 처리하며 group chat room은 서버 로컬 기능입니다. 각 peer는 `public-chat`, `event`, `dm`, `profile` 송신/수신을 독립적으로 허용하거나 차단할 수 있습니다.

Relay v2 설정은 `groups -> peers` 구조입니다. 각 group은 shared secret 하나를 가지며 peer에는 server ID, API URL, enabled 상태만 둡니다. 최초 설정은 한 서버에서 `shared-secret: ""`로 시작/리로드한 뒤 그 서버의 `config.yml`에 생성된 값을 같은 group의 다른 서버에 복사합니다. 기존 비어 있지 않은 secret은 자동 재생성하지 않고, 수동 secret이 32자 미만이면 invalid 상태로 남습니다. 양쪽 서버는 같은 group에서 서로를 peer로 등록해야 하며 같은 peer ID를 여러 local group에 중복 등록할 수 없습니다.

```yaml
server-relay:
  enabled: true
  server-id: "server1"
  groups:
    - id: "main"
      shared-secret: ""
      forwarding:
        enabled: false
      peers:
        - id: "server2"
          url: "https://server2.example.com/chat/api"
          enabled: true
```

direct relay는 5.0.0 방식처럼 요청별로 동작합니다. `/relay/v2/message`가 HKDF-SHA256 방향별 key와 AES-256-GCM으로 암호화·인증한 payload를 독립적으로 전달합니다. `/relay/v2/handshake`는 상태를 저장하지 않는 진단용 identity/health probe일 뿐 direct routing을 제어하지 않습니다. direct HTTP는 경고와 함께 허용됩니다. forwarding은 같은 group 안에서 peer 단위로 판단하며, http:// peer는 그 peer를 통한 forwarding만 제외되고 다른 https:// peer는 계속 사용할 수 있습니다.

Relay v2는 E2EE가 아니라 hop-by-hop authenticated encryption입니다. 중계 서버는 다음 hop으로 재암호화하기 위해 payload를 복호화하는 trusted participant입니다. group secret이 유출되면 해당 group 전체 서버에서 secret을 교체해야 합니다.

5.0.0 → 5.1.0 최초 migration에서는 기존 flat topology에서 group을 추측하지 않고 relay를 비활성화합니다. v2 group을 직접 정의한 뒤 `server-relay.enabled: true`로 바꾸고 `/kchat reload`를 실행하세요.

전체 protocol 및 운영 기준은 `docs/ko/13-relay-multi-server.md`를 참고하세요.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `server-relay`
- `discordsrv`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- Relay capability `game`은 이벤트 지원을 광고하며, 특정 이벤트 조회/동작 전달은 `game-request` 메시지를 사용합니다.
- Relay Protocol 2.2는 정규 이벤트/메시지와 삭제 capability를 전달합니다.
- 소유/관리 authority는 원본에 남습니다. Relay 라우팅 identity는 서버+UUID를 유지하지만 개인 차단은 실제 UUID로 통합되어 같은 계정에 모든 Relay 서버에서 적용됩니다.

Relay peer는 서명된 capability 범위 envelope를 교환합니다. source/send/receive 정책이 데이터 유형별로 독립적으로 차단합니다. 원본 서버 ID/UUID/stable message ID를 사용해 원격 표시명이나 로컬 숫자 ID가 권한 근거가 되지 않게 합니다.

## 문제 해결

- 원격 트래픽이 없으면 양쪽 서버 ID, peer URL/TLS, source 필터, 로그를 확인하세요.
- 서버 ID를 중복해서 사용하지 마세요.

---

← [Standalone, 어댑터 및 PiP](12-standalone-adapters.md) · [문서 홈](README.md) · [HTTPS 및 웹 호스팅](14-https-hosting.md) →
