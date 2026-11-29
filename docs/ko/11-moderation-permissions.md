# 관리 및 권한

> **기능 위치:** 관리자 → 콘텐츠 필터

[문서 홈](README.md)

## 사용 방법

- 관리자/모더레이터는 Admin과 사용자 프로필 관리 영역에서 사용자를 관리합니다.
- 채팅/업로드 제한, 역할 변경, 메시지/이벤트 관리, 필터, 계정/세션 관리가 주요 동작입니다.
- 모더레이터 기능은 항목별로 부여할 수 있습니다.

### 상세 사용법

### 웹 콘솔 명령어 패널

기본값은 비활성화입니다.

```yaml
commands:
  enabled: false
  allow-all: false
  min-role: "ADMIN"
  show-button: true
  run-from-chat-input: false
  show-when-input-starts-with-slash: true
  require-confirm: true
  max-length: 0
  broadcast-result-to-web-chat: false
```

`broadcast-result-to-web-chat: true`이면 웹 명령 실행 안내를 공개 웹 채팅과 현재 온라인 게임 플레이어에게 함께 표시합니다. 기존 콘솔/감사 로그는 그대로 유지하며 게임 표시 때문에 별도 로그를 추가하지 않습니다.

`allow-all: true`는 웹 계정에서 임의 서버 콘솔 명령을 실행할 수 있으므로 매우 위험합니다. HTTPS, 관리자 IP 제한, 강한 비밀번호와 최소 역할 설정 없이 사용하지 마세요.

`presets`로 허용할 명령을 제한하는 구성이 권장됩니다.

```yaml
commands:
  presets:
    - id: "day"
      label: "낮으로 변경"
      description: "현재 월드 시간을 낮으로 설정합니다."
      command: "time set day"
      confirm: true
```

### 관리자와 모더레이터 기능

웹 관리 기능은 설정과 역할에 따라 다음을 제공합니다.

- 메시지 삭제와 공개채팅 고정/삭제 동작 표시
- 고정 메시지 관리
- 게스트 및 IP 뮤트
- 사용자별 채팅/업로드 제한 및 사용자 프로필 이미지 삭제
- 모더레이터별 위임 권한 체크박스
- 활성 세션 확인 및 폐기
- 커스텀 이모지 폴더·파일 관리
- 업로드와 저장 사용량 확인
- 비공개 채팅 메타데이터 확인
- 서버 콘솔 명령 패널

```yaml
moderation:
  enabled: true
  allow-web-admin-panel: true
  allow-moderator-message-delete: true
  allow-moderator-guest-mute: true
  default-mute-minutes: 60
```

위 5개 `moderation.*` 정책 키는 **config.yml 전용 설정**입니다. Web Admin 설정 화면에는 의도적으로 편집 항목으로 노출하지 않으며, 변경하려면 `config.yml`을 수정한 뒤 KWC를 reload해야 합니다. 이 값들은 웹 moderation 기능 자체의 사용 가능 여부와 모더레이터 권한 범위를 제어합니다.

### 28.1 비공개 채팅 메타데이터 최고관리자

```yaml
private-chat-super-admins:
  - "ExactMinecraftName"
  - "00000000-0000-0000-0000-000000000000"
```

메타데이터 화면에서는 DM/그룹방 제목·참여자, 메시지 수, 대략적인 저장 용량, 보관 정책 상태, 잠금/자동삭제 제외와 남아 있는 메타데이터 관리 기능을 확인할 수 있습니다. 기존 정리 미리보기 숫자 workflow는 5.3.3에 포함되지 않습니다.

`direct-message.admin-audit.enabled`는 기본 OFF 읽기 전용 DM 본문 감사 스위치입니다. `private-chat-super-admins`에 정확히 지정된 계정만 접근할 수 있으며 감사 화면에서는 전송, 답글, 삭제, 읽음 처리를 할 수 없습니다. 각 페이지 열람은 `admin.dm-audit-read`로 기록됩니다. `group-chat.admin-audit.enabled`는 별도의 읽기 전용 그룹 본문 감사 스위치입니다.

### 28.2 감사 로그

```yaml
audit:
  enabled: true
  directory: "audit"
```

관리 동작은 기본적으로 `<KWC data dir>/audit` 아래 날짜별 로그에 추가됩니다. 웹 UI에는 표시되지 않습니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `admin`
- `moderation`
- `content-filter`
- `commands`
- `audit`
- `private-chat-super-admins`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 최종 권한 판정은 서버에서 하며 UI 표시 여부가 권한의 기준은 아닙니다.
- KWC 전역 역할과 그룹 방 역할은 별개입니다.

모든 관리 동작은 서버에서 다시 권한을 검증합니다. UI 숨김은 편의 기능일 뿐 보안 경계가 아닙니다. 전역 역할, 모더레이터 세부 권한, 그룹 방 역할, 비공개 채팅 메타데이터 최고관리자, 감사 로그는 서로 다른 개념입니다.

## 문제 해결

- 버튼은 보이는데 거부되면 정확한 capability와 대상 보호를 확인하세요.
- 프런트 DOM만 보고 권한 문제를 판단하지 마세요.


## 웹 설정 화면 (5.4.0)

웹 **관리자 → 설정**에서 고정 메시지 개수 표시(`MESSAGE/TITLE/BOTH/NONE`), DM/그룹 보관 기간 배지, 삭제/나가기 확인, 이미지·YouTube·외부 미디어 미리보기, 이모지 크기, 클립보드 업로드, 검색, 웹 회원가입/접두사 설정 및 서버 알림을 변경할 수 있습니다. 저장 시 `config.yml`에 영구 반영되며 실행 중인 웹에도 설정 갱신 이벤트가 전달됩니다. 고정 메시지 개수 표시 방식은 **관리자 전용**이고 일반 사용자에게는 제공되지 않습니다.

DM/그룹 보관 기간 표시, 메시지 삭제·그룹 나가기 확인, 이미지 미리보기 및 이모지 크기는 **관리자 → 설정**에서 서버 전체에 적용합니다. 계정별 표시 및 동작 설정은 제공하지 않으며 기존 개인값은 적용하지 않습니다. 개인 테마·글꼴·알림 설정은 계속 사용할 수 있습니다.

---

← [이벤트](10-events.md) · [문서 홈](README.md) · [Standalone, 어댑터 및 PiP](12-standalone-adapters.md) →
