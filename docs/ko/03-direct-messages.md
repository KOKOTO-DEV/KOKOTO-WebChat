# DM

> **기능 위치:** DM 버튼 → 대화

[문서 홈](README.md)

## 사용 방법

- **메시지**에서 1:1 대화를 엽니다.
- DM은 검색, 답글, 반응, 업로드, 읽음 상태, 입력 중 표시, 최신 메시지 이동을 지원합니다.
- 사용자는 자신이 보낸 DM만 삭제할 수 있고 DM에는 고정 기능이 없습니다.

### 상세 사용법

### 1:1 DM 메시지함

**Standalone 데스크톱 모드**에서 작업영역이 **900 × 480 이상**이면 메시지함은 대화 목록 부모 창으로 남고, 각 DM을 독립 자식 창으로 열 수 있습니다. 같은 DM을 다시 선택하면 새 창을 만들지 않고 기존 창을 활성화합니다. 자식창은 제목 드래그 이동, 바깥쪽 투명 8방향 resize 영역, 제목 더블클릭 최대화/복원을 사용하며 닫기는 기존 **닫기** 버튼으로만 수행합니다. 메시지함 부모를 닫으면 열린 DM 자식창과 그 안의 검색/프로필/설정 등 종속 팝업도 같이 닫힙니다. 작업영역이 기준보다 좁아지면 열린 자식창을 정리하고 현재 대화 하나를 단일-pane 화면으로 되돌립니다. 맵 어댑터 임베드 화면은 지원되는 멀티윈도우 배포 모드로 문서화하지 않습니다.

게임 내 DM 알림/기록은 클릭할 수 있습니다. DM 이름을 누르면 기존 `/kchat dm <player> ` 명령이 입력창에 올라오고, 메시지 본문을 누르면 `/kchat reply dm-<내부ID> `가 올라옵니다. 내부 ID는 사용자 권한을 대신하지 않으며 서버가 실제 DM 참여 여부를 다시 확인한 뒤 전송합니다. URL 부분은 기존 URL 열기 동작이 우선합니다. 저장된 DM이 Reply라면 실시간 수신/송신 echo와 과거내역 모두 공개채팅과 같은 `reply.game-preview` / `reply.game-prefix` 설정을 사용합니다. 웹에서 보낸 DM도 연동된 발신 플레이어가 게임에 접속 중이면 자기 Minecraft 채팅에 함께 표시됩니다.

웹에서도 DM 메시지의 Reply를 선택하면 원문과의 실제 관계를 저장합니다. 서버가 같은 thread의 메시지인지 검증하고 저장된 원문에서 canonical sender/preview를 만들어 표시하며, local 원문이 남아 있으면 클릭해 이동할 수 있습니다. metadata는 재시작 후에도 유지됩니다. 타 서버 Reply는 상대 서버의 숫자형 local DB ID 대신 stable relay message ID를 사용합니다.


기본값은 비활성화입니다.

DM 목록과 대화방 제목에 작은 보관 기간 배지가 표시됩니다. `30`은 기간 기준 30일 보관, `∞`는 기간 제한 없음, `30 −`는 **기간 기준 자동 삭제 예외**를 의미합니다. 마우스를 올리거나 모바일에서 누르면 설명이 나옵니다. 메시지 개수 제한은 예외 방에도 계속 적용될 수 있습니다. `direct-message.show-retention-indicator: false`로 화면 표시만 끌 수 있으며 삭제 정책은 바뀌지 않습니다.

```yaml
direct-message:
  enabled: true
  storage: "auto"
  retention-days: 0
  show-retention-indicator: true
  max-messages-per-thread: 0
  max-message-length: 500
  allow-web-send: true
  allow-game-send: true
  capture-game-whispers: true
  notify-on-login: true
  notify-on-message: true
  web-unread-badge: true
  confirm-delete: true
```

대상은 서버가 UUID를 알고 있는 플레이어입니다. 로컬 접속·계정 연동 기록뿐 아니라 서버 릴레이로 받은 게임/연동 웹 메시지에 `playerUuid`가 있으면 해당 발신자의 표시 이름과 실제 Minecraft 이름을 DM의 새 대화 대상 검색에 등록합니다. 따라서 타 서버 메시지에서 본 이름을 DM 검색창에 입력해 기존 전송 경로로 대화를 시작할 수 있습니다. 최근 이름은 `known-display-names.yml`에 보존되며 재시작 후에도 검색됩니다. UUID가 없는 게스트·Discord 메시지는 DM 대상에 등록하지 않습니다. `storage: auto`는 공개 채팅 저장방식이 `jsonl`일 때 DM도 JSONL을 사용하고, 그 외에는 SQLite를 사용합니다. 필요하면 `sqlite` 또는 `jsonl`을 직접 지정할 수 있습니다.

5.3.0의 DM에는 메시지 단위 **나에게만 숨김**이 없습니다. 사용자는 자신이 보낸 DM만 삭제할 수 있고, 삭제하면 양쪽 대화에서 제거되며 해당 메시지를 가리키던 Reply snapshot도 정리됩니다. `direct-message.confirm-delete`는 삭제 확인창 표시 여부를 제어합니다. 받은 DM은 수신자가 삭제할 수 없습니다. 서버 간 삭제는 대상 peer의 성공 응답을 받은 뒤 원본 서버에서도 제거합니다.

게임 명령어:

```text
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm list next
/kchat dm list prev
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
```

필요 권한:

```text
kwc.dm
```

### 15.1 게임 귓속말 복제

`capture-game-whispers: true`이면 다음 명령의 내용을 같은 KWC DM 스레드에도 저장합니다.

```text
/w /msg /tell /whisper /m /pm /message /t
```

같은 서버의 일반 Minecraft 귓속말은 대체하지 않고 기록만 복제합니다. 송신자와 수신자 모두 웹 DM에서 볼 수 있습니다. 타 서버 대상은 `이름@server-id`로 지정하며, 위 별칭들은 `/kchat dm 이름@server-id <메시지>`로 변환되어 서명된 서버 간 DM 릴레이로 전송됩니다. 서버를 지정하지 않은 `/kchat dm <이름>`은 현재 서버 사용자만 대상으로 합니다. 대상이 없는 `/r`, `/reply`는 기존 귓속말 플러그인의 최근 상대 상태와 충돌할 수 있으므로 가로채지 않습니다.

### 15.2 전송 및 읽음 상태

정상 전송 완료는 별도 문구를 표시하지 않습니다. 로컬 전송 요청을 처리 중일 때만 `전송중`, 전달을 확인할 수 없을 때만 `실패 · 재시도`가 시간 표시 옆에 짧게 표시됩니다. 읽음 상태는 DM의 모든 메시지에서 시간 표시 옆에 표시하며, 1:1 DM은 상대가 아직 읽지 않았으면 `미확인`, 읽으면 `✓`를 표시합니다. 그룹채팅은 기존처럼 미확인 수신자 수를 숫자로 표시합니다. 타 서버 DM은 수신 서버의 읽음 정보를 인증된 서버 릴레이로 돌려보내 원본 메시지 쪽에도 같은 상태를 반영합니다. 대화방을 다시 열 때 최신 읽음 ACK를 안전하게 재전송하므로 일시적인 릴레이 또는 HTTP 실패가 있었어도 이후 열람 시 체크표시를 복구할 수 있습니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `direct-message`
- `reply`
- `notifications`
- `ui`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- DM은 표시명이 아니라 안정적인 UUID/계정 식별자를 사용합니다.
- 읽음 위치와 알림 대상은 대화별로 저장되며 Relay 원격 DM도 원본 식별을 유지합니다.

DM 스레드는 표시명이 아니라 계정/UUID를 기준으로 식별합니다. 읽음 위치, Reply 메타데이터, 삭제 권한, Relay ACK는 서버에서 검증합니다. 데스크톱 Standalone은 독립 자식창을 사용할 수 있지만 모바일은 항상 single-pane입니다.

## 문제 해결

- 대화가 없으면 대상 식별, 차단, 보존 기간, Relay 연결을 확인하세요.
- 모바일 작성 중 최신 메시지 추적은 사용자가 최하단에 있을 때만 유지됩니다.


## 관리자 공통 표시 설정

DM/그룹 보관 기간 표시, 메시지 삭제·그룹 나가기 확인, 이미지 미리보기 및 이모지 크기는 **관리자 → 설정**에서 서버 전체에 적용합니다. 계정별 표시 및 동작 설정은 제공하지 않으며 기존 개인값은 적용하지 않습니다. 개인 테마·글꼴·알림 설정은 계속 사용할 수 있습니다.

---

← [공개채팅](02-public-chat.md) · [문서 홈](README.md) · [그룹채팅](04-group-chat.md) →
