# 공개채팅

> **기능 위치:** 메인 채팅창

[문서 홈](README.md)

## 사용 방법

- 메인 패널에서 공개 메시지를 읽고 보냅니다.
- 같은 화면에서 답글, @멘션, 반응, 검색, 업로드, 고정, 최신 메시지 이동을 사용합니다.
- 게스트 표시/전송 가능 여부는 서버 정책을 따릅니다.

### 상세 사용법

### 웹 UI 기본 사용법

채팅 패널의 주요 영역:

- 메시지 목록
- 메시지 입력창
- 로그인·로그아웃
- DM 및 그룹 채팅 메뉴
- 검색
- 고정 메시지
- 이모지 선택기
- 파일 업로드
- 알림 설정
- 관리자 패널

5.0.0부터 로그인 사용자의 시각 UI 설정은 여러 개의 KWC 계정 프로필로 저장할 수 있고, 게스트만 브라우저 로컬 프리셋을 사용합니다. 창 위치·크기·최소화 상태, 마지막 선택 프로필 ID, Web Push 등록은 localStorage/기기 상태로 남습니다. 로그인 사용자의 알림 종류와 키워드 알림은 브라우저별이 아니라 계정 공통입니다. 로그인 사용자의 알림함은 계정 공통으로 저장되어 PC와 모바일에서 최근 항목, 읽음/미읽음 상태, 비우기 상태와 배지 수가 함께 맞춰집니다.

5.3.0의 **사용자 프로필 카드**는 공개채팅/DM/그룹/사용자 목록의 이름을 누르거나 계정/사용자 메뉴에서 내 프로필을 열어 사용합니다. 채팅 설정에 접속상태/차단 관리가 중복 노출되지 않으며, 본인 프로필에서 온라인 상태(온라인/바쁨/오프라인)와 차단 사용자 목록을 관리합니다. 프로필에는 표시이름↔실제이름 토글, Game/Web 접속 상태, 다른 사용자에게 DM 보내기, 280자 소개/한마디가 있습니다. 다른 사용자의 Game/Web 상태 표시는 직접 DM을 여는 바로가기이며 사용자 이름은 계속 프로필을 엽니다. ADMIN은 다른 로컬 계정 프로필에서 USER/MODERATOR/ADMIN 역할을 변경할 수 있고 역할은 메시지 접두사 대신 프로필에 표시됩니다. 프로필 이미지는 없음/Minecraft Head/사용자 이미지 중 선택할 수 있고, 사용자 이미지는 PNG/JPEG/WebP/GIF 최대 2 MiB를 지원합니다. JPEG/PNG/WebP는 지원되는 EXIF/XMP/텍스트 메타데이터를 제거한 뒤 저장하며, GIF는 애니메이션 보존을 위해 원본 바이트를 유지합니다. 프로필 이미지는 일반 채팅 업로드와 분리된 계정 전용 저장소에 보관합니다. **오프라인**은 다른 사용자에게 실제 Game/Web 상태를 숨기고 온라인 인원/기본 온라인 목록에서도 제외합니다. 관리자 온라인 목록에서는 `오프라인 사용자 표시`를 선택해 알려진 오프라인 계정을 함께 볼 수 있지만 실제 미접속과 오프라인 표시 사용자를 구분하지 않습니다.

기본 UI 설정:

```yaml
ui:
  language: "en-US"
  language-fallback: "en-US"
  time-zone: "local"
  theme: "system"
  opacity: 0.92
  resizable: true
  remember-window-size: true
```

지원 언어:

- `en-US`
- `ko-KR`
- `ja-JP`
- `zh-CN`

지원 테마:

- `system`
- `dark`
- `light`
- `high-contrast`

### 공개 채팅

### 8.1 게임→웹

```yaml
chat:
  broadcast-ingame-chat-to-web: true
```

게임 플레이어의 일반 채팅을 웹 공개 채팅에 전달합니다. 플레이어 이름은 `player-display.mode`에 따라 결정됩니다.

### 8.2 웹→게임

```yaml
chat:
  send-web-chat-to-game: true
  web-user-to-game-format: "[Web] {player}: {message}"
  web-guest-to-game-format: "[Web Guest] {guest}: {message}"
  web-admin-to-game-format: "[Web Admin] {player}: {message}"
```

설정 템플릿의 `&` 색상 코드는 Minecraft 색상으로 변환되지만 사용자가 입력한 메시지 안의 색상 코드는 임의 변환하지 않습니다.

### 8.3 웹→웹

```yaml
chat:
  broadcast-web-chat-to-web: true
```

웹에서 보낸 공개 메시지를 현재 연결된 다른 웹 사용자에게 SSE로 전달합니다.

### 8.4 메시지 길이

```yaml
chat:
  max-message-length: 120
  max-url-message-length: 2048
```

일반 메시지와 URL 중심 메시지를 별도로 제한할 수 있습니다. `0`은 제한 없음입니다.

### 8.5 메시지 토큰

KOKOTO WebChat은 메시지를 저장하거나 릴레이하기 전에 관리자가 설정한 `:alias:` 토큰을 치환할 수 있습니다. 기본 alias는 영어만 제공하며 관리자가 원하는 언어의 alias로 바꾸거나 추가할 수 있습니다.

- `:enter:`, `:newline:`, `:nextline:`, `:linebreak:`, `:br:` → 다음 줄
- `:blankline:`, `:emptyline:`, `:paragraphbreak:` → 빈 줄 1개
- `:tab:`, `:indent:` → 설정된 수의 공백(기본 4칸)

알 수 없는 토큰은 그대로 유지하므로 ImageEmojis/커스텀 이모지 토큰과 충돌하지 않습니다. `:\n:` 같은 백슬래시 escape는 해석하지 않습니다. `custom`에는 출력 가능한 일반 문자 치환을 추가할 수 있습니다. Minecraft에서는 일반 CR/LF 입력은 기존처럼 한 줄로 평탄화하고, `newline`/`blank-line` alias가 만든 줄바꿈만 최종 게임 출력에서 명시적인 여러 채팅 줄로 보냅니다. 서버간 릴레이의 게임 출력도 같은 4.7.0 token-line 처리가 수신 서버에 있어야 합니다.

YAML 리스트 설정은 inline(`aliases: [bullet, arrow]`)과 block(`aliases:` 다음 줄의 `- bullet`) 형식을 모두 사용할 수 있습니다. 들여쓰기는 일반 ASCII 공백만 사용해야 하며 tab과 전각 공백은 사용할 수 없습니다. 잘못된 설정은 `/kchat reload`가 서비스를 중지하기 전에 거부하므로 기존 실행 설정과 UI 언어가 그대로 유지됩니다.

```yaml
message-tokens:
  enabled: true
  max-replacements-per-message: 24
  newline:
    aliases: [enter, newline, nextline, linebreak, br]
  blank-line:
    aliases: [blankline, emptyline, paragraphbreak]
  tab:
    aliases: [tab, indent]
    spaces: 4
  custom: {}
```

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `chat`
- `message-tokens`
- `reply`
- `pinned`
- `search`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 히스토리/동작은 HTTP API, 실시간 전달은 SSE를 사용합니다.
- 브라우저는 히스토리를 가상화하고 이전 기록 로드/모바일 키보드 변화 중 현재 메시지 anchor를 보존합니다.

공개 메시지의 최종 권위는 서버에 있습니다. 게임·웹·허용된 Relay 입력을 하나의 저장 메시지 모델로 정규화한 뒤 SSE로 브라우저에 전달합니다. 많은 기록은 가상 스크롤로 처리합니다.

## 문제 해결

- 실시간 메시지가 안 오면 SSE와 reverse-proxy buffering을 확인하세요.
- 화면이 튀면 페이지/API 빌드가 같은지 확인하고 브라우저 확장 없이 재현해보세요.

---

← [설치 및 첫 실행](01-installation.md) · [문서 홈](README.md) · [DM](03-direct-messages.md) →
