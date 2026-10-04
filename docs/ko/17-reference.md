# 참조

[문서 홈](README.md)

## 사용 방법

- `/kchat docs [ko|en|ja|zh]`는 언어별 Docs를 엽니다. `/kchat wiki` 또는 `/kchat wiki en`은 영문 Wiki를 열고, `/kchat wiki ko|ja|zh`는 해당 언어 Docs로 연결됩니다.
- 그 외 명령은 auth/account, DM/group/reply, `/kchat game`, 권한이 있을 때 admin 계열입니다.
- 이 페이지는 기능 학습 첫 문서가 아니라 빠른 색인으로 사용하세요.

### 상세 사용법

### 주요 명령어 전체 목록

사용자:

```text

`english`, `korean`, `japanese`, `chinese`, `한국어`, `日本語`, `中文`, `简体中文` 같은 언어명 별칭도 사용할 수 있습니다.
/kchat auth <code>
/kchat password <newPassword>
/kchat status
/kchat dm
/kchat dm list [pageSize]
/kchat dm unread [pageSize]
/kchat dm <player> <message>
/kchat dm read <player> [pageSize]
/kchat dm next
/kchat dm prev
/kchat dm delete <messageId>
/kchat reply <messageId> <message>
/kchat group list
/kchat group <room> <message>
/kchat group send <room> <message>
/kchat group read <room> [pageSize]
/kchat group next
/kchat group prev
```

관리자:

```text
/kchat reload
/kchat admin create <id>
/kchat admin password <id> <password>
/kchat admin role <id> <user|moderator|admin>
/kchat guest mute <guest|ip> <value> [minutes] [reason]
/kchat guest unmute <guest|ip> <value>
/kchat guest list
/kchat sessions
/kchat revoke <username>
```

명령 별칭:

```text
/kchat
```

그룹 별칭:

```text
/kchat gc
```

### 권한 전체 목록

```text
kwc.auth      웹 계정 연동
kwc.webchat   인증된 웹 채팅 사용
kwc.dm        DM 송수신 및 조회
kwc.reply     게임에서 공개 댓글 작성
kwc.group     그룹 채팅 사용
kwc.admin     플러그인 관리
kwc.update.notify  업데이트 알림 수신(OP 기본)
```

기본값:

- 사용자 기능 권한은 기본 허용
- `kwc.admin`, `kwc.update.notify`는 OP 기본

### 데이터 파일과 백업

주요 파일:

```text
<KWC data dir>/config.yml
<KWC data dir>/history.db
<KWC data dir>/direct-messages.db
<KWC data dir>/group-messages.db
<KWC data dir>/web-push-subscriptions.jsonl
<KWC data dir>/emojis/
<KWC data dir>/uploads/
<KWC data dir>/audit/
```

설정에 따라 이름은 달라질 수 있습니다.

권장 백업 대상:

- `config.yml`
- SQLite/JSONL 기록 파일
- `emojis/`
- 보존해야 하는 `uploads/`
- Web Push 구독과 VAPID 키 파일

SQLite 파일은 서버를 정상 종료한 뒤 복사하는 것이 가장 안전합니다.

### reload와 재시작 구분

`/kchat reload`로 적용 가능한 것:

- 대부분의 `config.yml` 변경
- HTTP 서비스와 서버 릴레이 재생성
- UI 기본 설정 갱신

서버 재시작이 필요한 것:

- JAR 교체
- Java 클래스 변경
- 다른 플러그인의 로드 순서 변경
- 환경에 따라 포트 점유나 웹 서버 자원 잠금이 남은 경우

`/kchat reload`가 `bluemap reload light`를 자동 요청합니다. 그래도 자산이 갱신되지 않거나 자동 실행에 실패한 경우 `/bluemap reload light`를 수동으로 실행합니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `config.yml`
- `lang/*.yml`
- `/kchat`
- `permissions`
- `data files`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.
오프라인 도움말은 WebChat과 같은 KWC HTTP API에서 제공됩니다. 브라우저에는 Markdown 원문이 아니라 렌더링된 HTML이 전달되며 제목, 목록, 표, 코드 블록, 내부 문서 링크와 안전한 외부 링크가 정상 동작합니다. 각 로컬 페이지의 상단/하단에는 같은 언어의 온라인 GitHub 문서와 영문 Wiki 링크가 있습니다. 공식 `en`, `ko`, `ja`, `zh-CN` 문서는 JAR에 포함됩니다. KWC는 시작할 때 `plugins/KOKOTO-WebChat/docs/_template/en/`과 `docs/TRANSLATING.md`를 갱신하므로, 번역할 때는 이 템플릿을 `docs/<locale>/`로 복사한 뒤 수정하세요. 사용자 locale 폴더는 업데이트로 덮어쓰지 않습니다. 선택 순서는 서버 사용자 번역 → 내장 공식 언어 → 내장 영문입니다.


## 동작 방식

- Core는 loader-neutral이고 platform module이 Bukkit/Fabric/Forge/NeoForge API를 연결합니다.
- 브라우저 frontend는 순서 있는 fragment에서 `inner.js`와 wrapper asset으로 생성됩니다. Relay Protocol 2.2가 5.3.x 계약입니다.

Reference는 명령, 권한 노드, 설정 키, 데이터 파일, 프로토콜/리비전, 빌드·배포 경계를 모아 보는 저수준 자료입니다. 평상시에는 해당 기능 문서를 먼저 보는 것을 권장합니다.

## 문제 해결

- 정확한 기본값은 같은 빌드에 포함된 `config.yml`을 기준으로 하세요.
- 명령 사용 가능 여부는 `/kchat` 도움말과 서버 권한을 기준으로 하세요.

---

← [문제 해결](16-troubleshooting.md) · [문서 홈](README.md)
