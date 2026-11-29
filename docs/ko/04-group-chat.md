# 그룹채팅

> **기능 위치:** 그룹채팅 버튼 → 채팅방

[문서 홈](README.md)

## 사용 방법

- **그룹채팅**에서 방을 만들거나 참여해 여러 명과 대화합니다.
- 검색, 답글, 반응, 업로드, 고정, 읽은 사람 수, 입력 중 표시는 방 단위입니다.
- 방 역할 owner/admin/member는 KWC 전역 역할과 별개입니다.

### 상세 사용법

### 그룹 채팅

그룹 채팅도 **Standalone 데스크톱 모드**의 900 × 480 이상 작업영역에서는 방 목록을 부모 창으로 두고 각 그룹방을 별도 자식 창으로 열 수 있습니다. 이동/투명 8방향 resize/제목 더블클릭 최대화 규칙은 DM과 같고, 그룹 목록 부모를 닫으면 모든 그룹 자식창과 방 만들기·방 설정·멤버 관리·고정 메시지 등 해당 창에 종속된 팝업이 함께 닫힙니다. 좁은 화면에서는 멀티윈도우를 자동으로 사용하지 않습니다.

게임 내 그룹 메시지도 클릭할 수 있습니다. 그룹/이름 영역을 누르면 기존 `/kchat group <room> ` 명령이 입력창에 올라오고, 본문을 누르면 해당 그룹 메시지에 대한 reply 입력이 준비됩니다. 서버가 현재 그룹 멤버십을 다시 확인하며 URL 부분은 기존 URL 열기 동작이 우선합니다. Reply가 붙은 그룹 메시지는 실시간 수신/송신 echo와 과거내역 모두 공개채팅과 같은 `reply.game-preview` / `reply.game-prefix` 표시 형식을 사용합니다.

웹 그룹 Reply도 metadata로 저장합니다. 서버는 같은 room의 메시지인지와 현재 멤버십을 검증하고 저장된 원문에서 sender/preview를 만들며, 재시작 후에도 유지합니다. local 원문이 남아 있으면 Reply 표시를 눌러 해당 메시지로 이동할 수 있습니다.

각 방의 방 설정에는 **멤버 입장/퇴장 알림 표시** 옵션이 있습니다. 켜면 실제 멤버십 변화가 `member_join` / `member_leave` 이벤트로 저장되어 그룹 기록과 온라인 멤버의 게임 알림에 표시됩니다. 직접 참가하거나 초대를 수락하면 입장 이벤트가, 직접 나가기·강퇴·차단으로 멤버십이 제거되면 퇴장 이벤트가 생성됩니다. **그룹채팅 창을 닫거나 다른 방으로 이동하거나 방을 숨기는 것은 퇴장이 아니며 퇴장 이벤트를 만들지 않습니다.** 멤버십 이벤트는 안내용이며 Reply 대상으로 선택할 수 없습니다.


그룹방 목록과 방 제목에 작은 보관 기간 배지가 표시됩니다. `30`은 기간 기준 30일, `∞`는 기한 없음, `30 −`는 **기간 기준 자동 삭제 예외**입니다. 마우스를 올리거나 모바일에서 누르면 자세한 설명을 볼 수 있습니다. 메시지 개수 제한은 별도로 적용될 수 있습니다. `group-chat.show-retention-indicator: false`는 표시만 숨기고 보관 정책은 변경하지 않습니다.

```yaml
group-chat:
  enabled: true
  allow-web-send: true
  allow-public-rooms: true
  allow-room-passwords: true
  retention-days: 30
  show-retention-indicator: true
  max-messages-per-room: 1000
  max-message-length: 500
  max-rooms-per-user: 20
  max-members-per-room: 50
  max-room-name-length: 32
  invite-expire-hours: 72
  sqlite-file: "group-messages.db"
```

웹 기능:

- 공개·비공개 방 생성
- 비밀번호는 평문이 아니라 PBKDF2 해시로 저장
- 선택적 비밀번호
- 플레이어 초대
- 초대 수락·거절
- 방 나가기
- 내 목록에서 숨김·복원
- 방 설정 변경
- 멤버 강퇴·차단·차단 해제
- 방장 이전
- 안 읽음 수 추적
- 방 내부 `owner/admin/member` 역할과 역할 변경
- 방별 고정 메시지 보기·고정·순서 변경·고정 해제
- 방 전체 메시지 삭제와 일반 멤버 자기 메시지 삭제 정책

게임 명령어:

그룹채팅의 모든 메시지에는 해당 메시지의 수신자 읽음 상태를 표시합니다. 숫자는 **메시지 전송 시점에 이미 방에 있었고 현재도 멤버인 수신자 중 아직 읽지 않은 사람 수**이며, 메시지를 보낸 사람은 수신자가 아니므로 계산 대상에 포함되지 않습니다. 미확인 수신자가 0명이면 숫자 대신 `✓`를 표시합니다. 정상 전송 완료 자체는 별도 문구로 표시하지 않습니다.

```text
/kchat group
/kchat group list
/kchat group rooms
/kchat group <room|id> <message>
/kchat group send <room|id> <message>
/kchat group read <room|id> [pageSize]
/kchat group next
/kchat group prev
```

별칭:

```text
/kchat gc ...
```

필요 권한:

```text
kwc.group
```

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `group-chat`
- `reply`
- `pinned`
- `search`
- `notifications`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 각 방은 멤버십, 로컬 역할, 읽음 위치, 알림 burst 상태를 독립적으로 저장합니다.
- Relay로 허용된 그룹 트래픽을 전달해도 방 권한의 기준은 원본에 남습니다.

각 방은 멤버십, 방 로컬 owner/admin/member 역할, 읽음 위치, 고정 메시지와 기록을 독립적으로 가집니다. KWC 전역 역할은 방 역할을 대체하지 않습니다. Relay를 거쳐도 원본 서버의 멤버십/권한 검증을 우회하지 않습니다.

## 문제 해결

- 권한이 이상하면 방 admin과 KWC moderator/admin을 구분해서 확인하세요.
- 일반 그룹 외부 알림은 방별 burst 제한 뒤 멈추지만 알림함 unread는 계속 쌓입니다.

---

← [DM](03-direct-messages.md) · [문서 홈](README.md) · [알림 및 Web Push](05-notifications.md) →
