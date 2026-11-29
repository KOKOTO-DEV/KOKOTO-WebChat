# 문제 해결

[문서 홈](README.md)

## 사용 방법

- 먼저 표시 환경을 구분하세요: Standalone/지도 어댑터, 데스크톱/모바일, PiP 여부입니다.
- 같은 계정으로 재현하고 공개/DM/그룹 중 차이가 있는지 기록하세요.
- 정확한 순서, 스크린샷/영상, 관련 로그를 수집하세요.

### 상세 사용법

### 문제 해결 빠른 표

### 웹 페이지가 열리지 않음

- `enabled: true` 확인
- `http.host`, `http.port` 확인
- 포트 충돌 확인
- 프록시 upstream이 `127.0.0.1:8899`인지 확인
- standalone이 필요하면 `frontend.standalone.enabled: true` 확인

### BlueMap 안에 버튼이 없음

- `adapters.bluemap.auto-install: true`
- `adapters.bluemap.auto-patch-webapp-conf: true`
- BlueMap 경로 설정 확인
- 서버 로그의 설치/패치 메시지 확인
- `/kchat reload`은 보통 `bluemap reload light`를 자동 실행하며, 필요한 경우에만 `/bluemap reload light`를 수동 실행
- 브라우저 캐시 새로고침

### 로그인 실패

- HTTPS/도메인 cookie 경로 확인
- 링크 코드 만료 여부 확인
- 로그인 잠금 로그 확인
- `auth.password-login` 확인
- 관리자 IP 제한 확인

### 웹 채팅은 보이지만 게임으로 안 감

- `chat.send-web-chat-to-game: true`
- 플레이어가 온라인인지 확인
- 다른 채팅 포맷 플러그인 충돌 확인
- 릴레이 메시지라면 `server-relay.delivery.game: true`

### 게임 채팅이 웹에 안 보임

- `chat.broadcast-ingame-chat-to-web: true`
- 플레이어 권한과 채팅 이벤트 취소 여부 확인
- 채팅 플러그인이 이벤트를 독점하는지 확인

### 댓글 클릭이 안 됨

- `reply.game-click.enabled: true`
- 로컬 게임 메시지면 `local-game-chat: true`
- 다른 채팅 포맷 플러그인과 충돌 여부 확인
- URL 부분은 댓글이 아니라 링크 열기가 정상

### 이모지 토큰이 그대로 보임

- KWC 이모지 파일 존재 확인
- ImageEmojis-Bero의 공용 폴더와 권한 확인
- `replaceInCommands: true`
- `/emojis reload`, `/emojis update`
- 릴레이 서버마다 동일한 이모지 파일 확인

### 서버 릴레이 403

- 받는 서버의 `peers[].id`와 보내는 서버의 `server-id` 비교
- 받는 서버에서도 `/kchat reload`
- 활성 피어 로그 확인

### 서버 릴레이 401

- 양쪽 실제 적용 비밀키 확인
- 프록시가 본문이나 HMAC 헤더를 변경하지 않는지 확인
- 서버 시간 동기화 확인

### Discord 서버명이 중복됨

- 모든 서버가 같은 수정 버전인지 확인
- 릴레이 수신 메시지를 별도 Discord 플러그인이 다시 보내는지 확인
- DiscordSRV가 게임 채팅을 전달하면 `game-relay-mode: "discordsrv"`

### Web Push가 안 됨

- HTTPS 확인
- 브라우저 알림 권한 확인
- Service Worker/Push API 지원 확인
- iOS는 홈 화면 웹앱인지 확인
- VAPID subject와 키 파일 확인

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `http`
- `security`
- `notifications`
- `server-relay`
- `upload`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 모든 표시 방식에서 같은 문제면 Core/공통 frontend, 특정 host만 문제면 adapter/presentation geometry일 가능성이 큽니다.
- UI 증상과 무관하게 서버 권한 판정이 최종 기준입니다.

문제 해결은 브라우저/표시, HTTP/SSE, 인증/권한, 저장소, Relay, 선택 연동 중 어느 경계에서 실패하는지부터 나눕니다. 데이터 파일을 직접 수정하기 전에 로그와 상태 출력을 확인하는 것이 우선입니다.

## 문제 해결

- 모바일 키보드 문제는 최하단 여부와 창 수동 리사이즈 여부를 기록하세요.
- 브라우저 한정 문제는 깨끗한 프로필로 재현해보세요.

## 빌드 대기와 진단 로그

Forge가 `listLibraries`에서 멈춘 것처럼 보이면 `.build-cache/build-logs/`의 실행별 로그를 확인하세요. 이 MCP 단계는 라이브러리를 해석·다운로드하므로 마지막 단계명만으로 특정 실패 원인을 확정할 수 없습니다. Windows Gradle 실행은 기본 무출력 1,200초·전체 7,200초 제한이며 상태 표시 문구는 제한 시간을 연장하지 않습니다. `KWC_BUILD_IDLE_TIMEOUT_SECONDS`, `KWC_BUILD_TIMEOUT_SECONDS`로 조정할 수 있습니다(0은 해당 제한 해제). 프로젝트·캐시·임시 폴더가 있는 드라이브의 여유 공간도 확인하세요. 기본 사전 검사 기준 3 GiB는 48종 전체 빌드에 충분한 공간을 보장하지 않습니다. `kwc-platform-forge\build-target.bat 1.20.2 --fast`로 문제 타깃을 먼저 재현하고, 배포 전에는 전체 clean 빌드를 수행하세요.

---

← [업데이트 및 마이그레이션](15-upgrades-migration.md) · [문서 홈](README.md) · [참조](17-reference.md) →
