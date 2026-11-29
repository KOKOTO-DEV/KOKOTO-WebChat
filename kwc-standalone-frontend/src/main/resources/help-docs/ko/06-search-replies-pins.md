# 검색, 답글 및 고정

> **기능 위치:** 채팅 헤더 → 검색 / 고정 메시지

[문서 홈](README.md)

## 사용 방법

- 공개채팅, DM, 그룹채팅에서 보존된 메시지를 검색합니다.
- 답글은 대상 참조/미리보기를 유지합니다. 공개/그룹에는 고정 패널이 있고 DM에는 의도적으로 없습니다.
- 과거 기록을 볼 때 최신 메시지 이동을 사용합니다.

### 상세 사용법

### 채팅 기록과 검색

권장 저장 방식은 SQLite입니다.

```yaml
chat:
  history-storage: "sqlite"
  history-sqlite-file: "history.db"
  history-retention-days: 5
  history-size: 0
  history-page-size: 80
```

저장 방식:

- `sqlite`: 검색과 장기 운영에 권장
- `jsonl`: 단일 JSONL 파일을 사용하는 레거시 방식
- `memory`: 서버 재시작 시 기록이 사라짐

`history-retention-days: 0`은 기간 제한 없음, `history-size: 0`은 개수 제한 없음입니다.

JSONL에서 SQLite로 최초 이전:

```yaml
chat:
  history-sqlite-migrate-jsonl: true
```

검색:

```yaml
search:
  enabled: true
  result-limit: 50
```

검색할 수 있는 조건:

- 메시지 본문
- 작성자
- 날짜 및 시간 범위
- 메시지 출처
- 시스템·이벤트 메시지 포함 여부

검색 결과를 클릭하면 해당 메시지 주변 기록으로 이동합니다. 결과 제한을 지나치게 크게 설정하면 DB, 메모리와 응답 크기 부하가 증가합니다.

### 공개 메시지 댓글

```yaml
reply:
  game-click:
    enabled: true
    local-game-chat: true
  game-command-format: "&8[&dReply&8] &f{player}&7: &f{message}"
  game-preview:
    enabled: true
    format: "&7{sender}: {preview}"
    max-length: 120
  game-prefix:
    enabled: true
    text: "↪ [Reply] "
```

메시지의 URL이 아닌 본문을 클릭하면 다음 명령이 자동완성됩니다.

```text
/kchat reply <messageId>
```

전송:

```text
/kchat reply <messageId> <message>
```

필요 권한:

```text
kwc.reply
```

`local-game-chat: true`는 일반 로컬 게임 채팅도 클릭 가능한 컴포넌트로 다시 출력합니다. 채팅 포맷 플러그인과 충돌하면 `false`로 변경하세요. 이 값을 꺼도 웹→게임과 서버 릴레이 메시지의 댓글 기능은 유지됩니다.

URL 조각은 링크 열기 동작이 우선하며 나머지 본문만 댓글 명령을 제안합니다.

### 고정 메시지

```yaml
pinned:
  enabled: true
  max-pins: 20
  show-to-logged-out: true
  count-display: MESSAGE
  preserve-uploads: true
```

`pinned.count-display`는 `MESSAGE`(기본값: 고정 바에 "외 N건"), `TITLE`(고정 메시지 창 제목 옆에 전체 건수), `BOTH`(둘 다), `NONE`(미표시)을 지원합니다. 제목의 숫자는 전체 건수, 고정 바의 숫자는 현재 표시 중인 한 건을 제외한 건수입니다. 공개 채팅과 그룹채팅에 적용되며, DM에는 고정 메시지 기능이 없습니다.

- 고정 메시지는 일반 기록과 별도로 저장됩니다.
- 상단의 축약 바에서 열 수 있습니다.
- `preserve-uploads: true`이면 고정 메시지가 참조하는 업로드 파일은 보관 정리에서 제외됩니다.
- 관리자·모더레이터의 고정/삭제 버튼은 실수 방지를 위해 관리 패널 토글을 켰을 때만 표시됩니다.
- 오픈채팅과 그룹채팅의 **고정한 사용자** 표시는 일반 사용자 이름과 동일하게 표시명 / 실제 이름 전환을 따릅니다. 구조화된 고정자 정보가 없던 이전 오픈채팅 고정 기록은 기존 저장 이름을 fallback으로 사용합니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `search`
- `reply`
- `pinned`
- `chat.history`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 검색은 현재 DOM뿐 아니라 서버에 보존된 히스토리를 조회합니다.
- 답글은 안정적인 대상 정보를 저장하고 고정 순서는 메시지 순서와 별도로 저장됩니다.

검색은 저장 기록을 조회하고, Reply는 원문 권위 메타데이터와 필요 시 stable Relay ID를 보존하며, 고정은 저장 메시지를 참조합니다. 메시지 이동/기록 로딩은 화면 위치 anchor를 보존합니다.

## 문제 해결

- 검색 결과 없음은 보존 기간/범위/삭제 때문일 수 있습니다.
- 답글 미리보기가 없으면 원본 메시지가 더 이상 보존되지 않는지 확인하세요.

---

← [알림 및 Web Push](05-notifications.md) · [문서 홈](README.md) · [프로필, 접속 상태 및 차단](07-profiles-presence-blocking.md) →
