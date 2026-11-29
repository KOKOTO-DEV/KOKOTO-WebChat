# 반응 및 이모지

[문서 홈](README.md)

## 사용 방법

- 메시지 동작 버튼에서 반응을 추가합니다.
- 이모지/반응 피커는 검색, 최근 항목, 즐겨찾기를 지원합니다.
- 커스텀 이모지는 정규 토큰을 사용하며 웹 UI에서 애니메이션을 표시할 수 있습니다.

### 상세 사용법

### 커스텀 이모지

```yaml
emoji:
  enabled: true
  show-button: true
  directory: "emojis"
  max-file-size-kb: 512
  max-total-size-mb: 64
  render-size-px: 32
  picker-size-px: 44
  message-token-limit: 12
  token-format: "short"
```

폴더 예시:

```text
<KWC data dir>/emojis/default/wave.png
<KWC data dir>/emojis/reaction/happy.gif
```

토큰:

```text
:default/wave:
:reaction/happy:
:emoji:default/wave:
```

`token-format: short`는 선택기에서 `:pack/name:`을 삽입하고 `legacy`는 `:emoji:pack/name:`을 삽입합니다. 두 형식 모두 읽을 수 있습니다.

관리자는 웹 이모지 관리 화면에서 폴더 생성, 파일 업로드, 이름 변경과 삭제를 할 수 있습니다. 이름을 바꾸면 과거 메시지 토큰이 더 이상 파일을 찾지 못할 수 있습니다.

### 21.1 게임 측 이모지 처리

기본값:

```yaml
emoji:
  game-link:
    enabled: false
```

`false`는 웹→게임 토큰을 그대로 보존합니다. ImageEmojis-Bero 같은 게임 플러그인을 사용할 때 권장됩니다.

KWC 자체 변환을 사용할 때:

```yaml
emoji:
  game-link:
    enabled: true
    mode: "link"
    label-format: ":{id}:"
    max-links-per-message: 4
```

모드:

- `preserve`: 토큰 그대로
- `label`: 라벨만 출력
- `link`: 라벨과 짧은 이미지 URL 출력

### ImageEmojis-Bero 1.9.x 연동

권장 ImageEmojis-Bero 설정:

```yaml
emojisFolder: "/KOKOTO-WebChat/emojis"
templateFormat: ":<emoji>:"
replaceInCommands: true
```

플레이어 권한:

```text
imageemojis.use
```

`replaceInCommands: true`는 `/kchat reply`, `/kchat dm`, `/kchat group` 안의 토큰을 게임 glyph로 변환하는 데 필요합니다.

서버 릴레이 환경에서는 각 서버에 동일한 팩 이름과 파일 이름을 배치해야 합니다. KWC은 웹 기록과 릴레이에는 원본 토큰을 보존하고 게임 출력 시 수신 서버의 runtime token→glyph 매핑을 사용합니다.

이모지 변경 후 권장 순서:

```text
/emojis reload
/emojis update
```

필요하면 재접속하여 리소스 팩을 갱신합니다. 상세 내용은 `08-reactions-emojis.md`를 참고하세요.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `emoji`
- `notifications.notify-reactions`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 이모지 ID/메타데이터/권한/반응 상태는 서버가 기준입니다.
- Relay는 브라우저 전용 마크업 대신 정규 토큰을 유지합니다.

반응 변경 권위는 메시지 원본 서버가 가집니다. 커스텀 이모지 ID/메타데이터는 서버가 관리하고 검색/즐겨찾기는 표시 및 계정 선호 설정입니다. Relay는 허용된 반응 변경을 전달하지만 수신 서버를 권위 서버로 바꾸지 않습니다.

## 문제 해결

- 이모지가 없으면 카탈로그/권한/파일 제한/공개 URL을 확인하세요.
- 게임에 토큰 문자열이 보이면 게임측 이모지 연동을 확인하세요.

같은 이름의 이모지 교체: 관리자 삭제는 원본 파일과 연결된 PNG 파일을 실제로 제거합니다. 이미지 URL에 내용 버전을 넣어 이름과 파일 크기가 같아도 내용이 달라지면 새 이미지로 표시하며, 열린 채팅과 반응 이미지도 카탈로그 갱신 시 함께 갱신합니다. 수정본 배포 후 페이지를 새로고침하세요. 관리자 UI 밖에서 파일을 직접 바꾼 경우에는 서버 reload/restart로 카탈로그도 갱신해야 합니다.

이모지가 많은 폴더는 전체 스크롤 높이를 고정하고 보이는 항목만 갱신해 모바일 스크롤 위치가 튀지 않도록 합니다.

---

← [프로필, 접속 상태 및 차단](07-profiles-presence-blocking.md) · [문서 홈](README.md) · [파일 업로드 및 미디어](09-file-uploads.md) →
