# 파일 업로드 및 미디어

> **기능 위치:** 입력창 → 첨부 / 드래그 앤 드롭

[문서 홈](README.md)

## 사용 방법

- 업로드 버튼, 드래그 앤 드롭, 지원되는 클립보드 붙여넣기로 파일을 첨부합니다.
- 공개/DM/그룹 입력창 모두 서버 제한 범위에서 다중 파일을 지원합니다.
- 이미지/영상/오디오는 설정에 따라 미리보기를 표시합니다.

### 상세 사용법

### 파일과 클립보드 업로드

```yaml
upload:
  enabled: true
  allow-guest-upload: false
  allow-user-upload: true
  allow-moderator-upload: true
  allow-admin-upload: true
  cooldown-seconds: 5
  max-uploads-per-minute: 4
  max-file-size-mb: 20
  max-total-size-mb: 0
  max-files-per-message: 3
  directory: "uploads"
  retention-days: 5
  clipboard-upload-enabled: true
  clipboard-upload-send-mode: "insert"
```

지원 기본 확장자:

- 이미지: PNG, JPG, JPEG, GIF, WEBP
- 영상: MP4, WEBM
- 오디오: MP3, M4A, OGG, WAV, FLAC

`max-total-size-mb: 0`은 전체 제한 없음입니다. 제한을 사용하면 오래된 미참조 업로드를 먼저 정리하고, 그래도 부족하면 새 업로드를 거부합니다. 이 용량 quota 정리는 기간 기반 retention과 별개입니다.

클립보드 모드:

- `insert`: URL을 입력창에 삽입
- `send`: 업로드 후 즉시 전송

**Standalone 데스크톱 멀티윈도우**에서는 분리된 개별 DM/그룹 대화창도 각각 독립적인 드래그 앤 드롭 업로드 대상입니다. 파일을 자식 창에 놓으면 해당 DM 스레드/그룹 방을 활성화한 뒤 그 대화의 입력창에 업로드 URL을 넣으며, 기존 DM/그룹 목록 부모 창으로 드롭하는 동작도 그대로 사용할 수 있습니다.

`filename-mode: original`은 sanitize한 Unicode 원본명을 유지하되 연속 공백을 `-`로 바꿉니다. 예를 들어 `내 스크린샷 01.png`는 `내-스크린샷-01.png`가 됩니다. 클립보드 업로드는 `clipboardData.files`에서 얻은 긴 파일명을 우선합니다. Windows/Chromium이 다른 클립보드 항목에서 `202608~1.JPG` 같은 DOS 8.3 별칭을 주더라도 긴 이름을 얻을 수 있으면 원래 긴 이름을 사용합니다. 브라우저가 8.3 별칭만 제공하는 경우에는 그 잘못된 별칭을 원본명으로 보존하지 않고 `clipboard-...` 형식의 이름으로 대체합니다.

자세한 보안 기준은 `09-file-uploads.md`를 참고하세요.

### 미디어와 링크 미리보기

기본 업로드 미리보기:

```yaml
upload:
  preview-images: true
  preview-videos: true
  preview-audio: true
```

YouTube:

```yaml
preview:
  youtube-embed-enabled: true
  youtube-click-to-load: true
  youtube-nocookie: true
  youtube-max-embeds-per-message: 1
```

YouTube Shorts도 일반 YouTube 경로로 처리하며 세로 비율을 사용합니다. `ui.image-preview-max-per-message`와 `ui.image-preview-max-height`로 메시지별 미리보기 수와 최대 높이를 제한할 수 있습니다.

Google Drive 이미지 미리보기는 `ui.google-drive-image-preview`와 `ui.google-drive-preview-mode`로 선택적으로 켤 수 있습니다.

TikTok/X:

```yaml
preview:
  social-embeds:
    enabled: true
    click-to-load: true
    max-embeds-per-message: 2
    tiktok:
      enabled: false
    x:
      enabled: false
      theme: "auto"
      dnt: true
```

외부 임베드는 사용자 브라우저가 제3자 서비스에 요청하므로 공개 서버에서는 `click-to-load: true`를 권장합니다.

Discord CDN 캐시:

```yaml
preview:
  external-media-cache-enabled: true
  cache-discord-cdn: true
  external-media-cache-retention-days: 5
```

만료되는 Discord 첨부 URL을 서버에 임시 보관해 미리보기를 유지합니다.

## 설정 / 운영

이 기능과 가장 직접적으로 관련된 설정 영역은 다음과 같습니다.

- `upload`
- `preview`
- `moderation`
- `content-filter`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- 업로드는 서버가 관리하고 메시지는 관리 파일 참조를 저장합니다.
- `upload.retention-days`는 실제 보존 기간입니다. 일반 메시지가 계속 참조하더라도 기간이 지나면 삭제하며, 서버 시작/업로드 시점뿐 아니라 장기 가동 중에도 주기적으로 정리합니다.
- `pinned.preserve-uploads: true`이면 공개채팅 및 그룹채팅 고정 메시지 snapshot이 참조하는 첨부파일은 기간 정리에서 제외합니다.

업로드는 저장 전에 서버에서 크기·형식·파일명 검증을 거칩니다. 공개/DM/그룹 메시지는 대상 메시지에 첨부 메타데이터를 연결합니다. 미디어 미리보기는 렌더링 기능이며 업로드 권한을 바꾸지 않습니다.

## 문제 해결

- 미디어 404는 프록시 경로와 `upload.public-base-url`을 확인하세요.
- 특정 창에서만 drag/drop이 되면 해당 compose surface의 drop handler를 확인하세요.

---

← [반응 및 이모지](08-reactions-emojis.md) · [문서 홈](README.md) · [이벤트](10-events.md) →
