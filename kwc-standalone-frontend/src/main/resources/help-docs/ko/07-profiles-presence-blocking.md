# 프로필, 접속 상태 및 차단

> **기능 위치:** 프로필 / 사용자 설정

[문서 홈](README.md)

## 사용 방법

- 사용자 이름에서 프로필을 열고 자신의 프로필에서 표시 정보/노출 상태를 관리합니다.
- 간단 목록에는 대표 접속 상태 하나, 프로필에는 Game/Web 상태를 각각 표시할 수 있습니다.
- 차단은 개인/계정 기준이며 차단된 콘텐츠와 입력 중 활동을 숨깁니다. 차단 기준은 실제 Minecraft UUID이므로 같은 계정은 Relay 서버별로 따로 차단하지 않고 모든 서버에서 한 번에 차단됩니다. KWC가 게임으로 전달하는 채팅에도 같은 차단 목록이 적용되며, Bukkit/Paper에서는 일반 게임 채팅의 수신자 목록에도 적용됩니다.

### 상세 사용법

### 계정 연동과 로그인

### 10.1 게임 계정 연동

웹 UI에서 연동 코드를 발급한 뒤 게임에서 실행합니다.

```text
/kchat auth <code>
```

필요 권한:

```text
kwc.auth
```

관련 설정:

```yaml
auth:
  enabled: true
  link-code-length: 6
  link-code-expire-seconds: 180
  link-code-cooldown-seconds: 3
  link-code-max-per-minute: 10
```

### 10.2 비밀번호 로그인

게임에서 웹 로그인 비밀번호를 설정합니다.

```text
/kchat password <newPassword>
/kchat status
```

```yaml
auth:
  password-login: true
  remember-session-days: 30
```

비밀번호는 해시로 저장되지만 HTTP 전송은 암호화되지 않으므로 공개 운영에서는 HTTPS가 필요합니다.

### 10.3 역할

역할:

- `USER`
- `MODERATOR`
- `ADMIN`
- 로그인하지 않은 게스트 역할

권한 기반 자동 관리자:

```yaml
auth:
  auto-admin-from-permission: true
  admin-permission: "kwc.admin"
```

### 10.4 로컬 관리자 계정

Minecraft UUID와 연결되지 않은 웹 관리자 계정을 만들 수 있습니다.

```yaml
admin:
  allow-local-admin-accounts: true
```

명령어:

```text
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
```

### 10.5 세션 관리

```text
/kchat sessions
/kchat revoke <username>
```

`revoke`는 해당 사용자의 활성 웹 세션을 폐기하고 연결된 브라우저에 인증 만료를 알립니다.

### 로그인 보안

```yaml
security:
  login-fail-limit: 5
  login-fail-window-seconds: 300
  login-lock-seconds: 600
  max-sse-connections-per-ip: 10
  max-sse-connections-total: 500
```

- 반복 로그인 실패 시 IP 기준 임시 잠금
- IP별 SSE 연결 수 제한
- 서버 전체 SSE 연결 수 제한

각 제한값의 `0`은 해당 제한 비활성화입니다.

관리자 로그인 IP 제한:

```yaml
admin:
  allow-admin-login-from: []
```

빈 목록은 IP 제한 없음입니다. 공개 관리자 계정은 HTTPS와 강한 비밀번호를 사용하세요.

### 게스트 채팅과 캡차

```yaml
guest:
  enabled: true
  allow-custom-name: true
  name-prefix: "Guest-"
  cooldown-seconds: 6
  max-messages-per-minute: 50
  block-player-name-spoofing: true
```

`block-player-name-spoofing`은 게스트가 실제 플레이어 이름을 사칭하는 것을 제한합니다. `blocked-names`에는 관리자·서버를 사칭하기 쉬운 이름을 추가할 수 있습니다.

캡차:

```yaml
captcha:
  mode: "math"
  math-complexity: "normal"
  expire-seconds: 120
  require-on-each-message: false
  pass-valid-minutes: 120
```

`captcha.mode`는 `off` / `math` / `text` / `mixed`를 지원합니다. 산술 문제는 `Solve:` 같은 언어 문구 없이 `7 + 5 = ?` 형태의 식만 표시합니다. `captcha.math-complexity`는 `easy`(한 자리 덧셈/뺄셈), `normal`(덧셈/뺄셈/곱셈), `hard`(더 큰 수와 정수로 나누어떨어지는 나눗셈 포함)를 선택합니다. 문자형의 `코드 입력:` 안내는 KWC 선택 언어로 번역됩니다.

`require-on-each-message: false`이면 한 번 통과한 뒤 설정 시간 동안 재사용할 수 있습니다.

게스트/IP 뮤트:

```text
/kchat guest mute guest <name> [minutes] [reason]
/kchat guest mute ip <address> [minutes] [reason]
/kchat guest unmute guest <name>
/kchat guest unmute ip <address>
/kchat guest list
```

### 플레이어 이름 표시, hover와 클릭

```yaml
player-display:
  mode: "name"
  strip-colors: true
```

모드:

- `name`: 실제 Minecraft 계정명
- `display-name`: 서버 표시명
- `custom-name`: 플러그인이 보관한 사용자 지정 표시명

웹 발신자의 게임 내 이름 hover:

```yaml
chat:
  game-name-hover:
    enabled: false
    text: "&f{real}"
```

지원 placeholder:

- `{display}`
- `{real}`
- `{uuid}`
- `{source}`

이름 클릭:

- 같은 서버 게임 플레이어: `/w <실제이름> `
- 웹 사용자: `/kchat dm <실제이름> `
- 다른 서버 게임 플레이어: `/kchat dm <실제이름>@<server-id> `

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `player-display`
- `guest`
- `auth`
- `security`
- `ui.user-profiles`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 식별은 안정적인 계정/플레이어 UUID를 사용하고 표시명은 표현용 메타데이터입니다.
- Invisible/offline는 실제 Game/Web 상태를 다른 사용자에게 숨겨야 하며 개인 차단은 관리자 제재와 별개입니다.

사용자 식별은 UUID/계정 기준이며 표시명은 표현용 메타데이터입니다. Presence는 Game/Web 상태를 조합하지만 Invisible이면 타인에게 내부 상태를 숨깁니다. 개인 차단은 상대 계정 자체를 바꾸지 않고 내 표시/입력중 상태 등을 억제합니다.

## 문제 해결

- 이름 변경 후에는 표시명보다 UUID/계정 기준으로 확인하세요.
- Invisible 상태가 노출되면 모든 목록/프로필 화면을 확인하세요.

---

← [검색, 답글 및 고정](06-search-replies-pins.md) · [문서 홈](README.md) · [반응 및 이모지](08-reactions-emojis.md) →

### 5.4.0 웹 전용 회원가입

웹 회원가입은 **기본적으로 꺼져 있습니다**. Minecraft 계정 없이 가입하도록 허용하려면 `auth.enabled: true`, `auth.password-login: true`, `auth.online-registration: true`를 설정하고 `/kchat reload` 후 로그아웃 상태의 웹 로그인 창에서 **회원가입**을 선택합니다. 외부 공개 서버는 HTTPS를 사용하세요. 웹 ID는 영문·숫자·밑줄 3~16자(첫 글자도 숫자/밑줄 가능, 대소문자 구분 없이 중복 금지)이며 웹 계정 로그인은 `web:<사용자명>`을 사용합니다. 가입 비밀번호 길이는 `auth.registration-password-min-length`(기본 12, 허용 8~128)와 `auth.registration-password-max-length`(기본 128, 허용 최소 길이~256)로 설정합니다. 기존 비밀번호는 로그인 시 새 길이 정책에 영향받지 않습니다.

웹 로그인은 기본적으로 `web:<사용자명>`이 필요합니다. `auth.web-login-without-prefix: true`(기본 `false`)로 설정하면 동명 Minecraft/로컬 계정이 없는 경우 `사용자명`만으로 로그인할 수 있습니다. 같은 이름의 계정이 있다면 접두사 없는 ID는 기존 Minecraft/로컬 계정을 가리키므로 웹 계정은 `web:<사용자명>`을 명시해야 합니다.

웹 전용 계정은 Minecraft와 별도의 고유 프로필/UUID, 기본 또는 사용자 지정 아바타를 사용합니다. 게임 플레이어가 접속하면 **별도 Minecraft UUID 계정**이 등록됩니다. **이름이 같아도 자동 연결되지 않으며**, 계정 양방향 연동 및 기존 DM·그룹 기록 병합은 5.4.0에 포함되지 않습니다. 업데이트 전 `accounts.yml`을 백업하세요. 기존 웹 계정의 UUID가 비어 있으면 로드 시 웹 전용 ID가 보완됩니다.

