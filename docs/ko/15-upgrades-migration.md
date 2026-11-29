# 업데이트 및 마이그레이션


## 5.4.0

5.4.0은 설정 스키마를 5.3.0에서 5.4.0으로 올리고 Relay Protocol 2.2는 유지합니다. 마지막 배포 버전 5.3.3의 JAR을 교체하기 전에 KWC 데이터 전체를 백업하세요. 미배포 5.3.4에서 개발했던 변경사항은 5.4.0에 포함됩니다. 실제 서버에 적용하기 전 설정 이전·웹 전용 계정·프로필 UUID·저장 대화 PDF 창을 별도 테스트하세요.

`release-version`은 현재 KWC 제품 릴리즈 표시값이며 자동으로 현재 버전에 맞춰집니다. `config-version`은 이와 별개인 설정 스키마/마이그레이션 표식입니다.

[문서 홈](README.md)

## 사용 방법

- 업데이트 전 KWC 데이터 디렉터리를 백업하세요.
- 바이너리를 교체하고 데이터/config를 유지한 뒤 서버를 시작해 마이그레이션 로그와 로그인/공개/DM/그룹/업로드/알림/Relay를 테스트하세요.
- KWC는 모든 버전/config 변경 때 브라우저를 강제로 새로고침하지 않습니다.

### 상세 사용법

### 설정 업그레이드와 마이그레이션 파일

기존 설정값은 보존하지만 기존 설정 파일의 주석/레이아웃을 이어 붙이는 방식은 사용하지 않습니다. migration이 활성화되면 실행 중 플러그인의 최신 번들 `config.yml`을 새 뼈대로 만들고 기존 사용자 설정값만 그 위에 덮어씁니다. 따라서 이전 주석·순서·공백·들여쓰기는 버리고 최신 번들 주석과 레이아웃으로 통일합니다.

현재 버전의 전체 기준 파일은 항상 다음 위치에 생성됩니다.

```text
<KWC data dir>/config-reference-5.4.0.yml
```

이 파일은 `ui.language`가 선택한 내장 언어(`en-US`, `ko-KR`, `ja-JP`, `zh-CN`)와 같은 언어로 렌더링한 현재 기본 설정의 관리자 확인용 사본입니다. 지원하지 않는 사용자 정의 UI 언어는 영어 설정 표현을 사용합니다. reference 파일은 migration 입력으로 사용하지 않습니다. `/kchat reload`는 실제 서비스를 중지하기 전에 YAML을 검증하므로 잘못된 YAML이면 기존 실행 설정을 유지합니다.

`config-version`이 없거나 현재 config 스키마 버전과 다르면 KWC가 실제 `config.yml`에 대해 한 번의 마이그레이션을 수행합니다.

- 최신 번들 `config.yml`을 새 파일의 뼈대로 사용합니다.
- 기존 사용자 설정값을 그 위에 덮어씁니다.
- 구버전 주석·순서·공백·들여쓰기는 가져오지 않습니다.
- 이전 `config-version`에 `_auto_migration`이 없었다면 실제 버전 업그레이드 전에 기존 `config.yml`을 통째로 백업합니다.
- 이미 존재하는 설정의 기본값이 새 버전에서 바뀐 경우에는 자동 덮어쓰지 않고 검토 대상으로 남깁니다.
- 실제 파일의 표식을 `config-version: "5.4.0_auto_migration"`로 바꿉니다.

그 다음 다음 파일을 생성합니다.

```text
<KWC data dir>/config-migration-5.4.0.yml
```

이 파일은 더 이상 누락 설정을 복사해 넣는 fragment가 아니라 **검토 보고서**입니다. 이전 버전의 생성된 `config-reference-*`, `config-migration-*`, `config-upgrade-*` 파일은 자동 정리하고 현재 버전 파일만 유지합니다. 자동 삽입된 설정 수, 사용자가 판단해야 하는 기본값 변경, 최종 확인용 정확한 버전 표식, current-vs-reference **설정값 의미 diff**를 기록합니다. Difference는 파싱된 YAML path/value만 비교하며 주석, 빈 줄, 들여쓰기, 따옴표 스타일, 줄 위치, 키 순서는 무시합니다. 각 Difference 블록은 설명 주석을 반복 복사하지 않고 해당 설정의 실제 YAML 값 블록만 표시하며, list/map은 여러 줄 구조를 유지합니다. 누락 설정과 주석은 이미 실제 config의 적절한 위치에 들어가므로 diff 최상단에 거대한 reference-only 블록으로 몰리지 않습니다.

판정 기준:

| 실제 `config.yml` 상태 | 동작 |
|---|---|
| `config-version` 없음 또는 이전/다른 버전 | migration을 수행하고 `5.4.0_auto_migration`으로 표시한 뒤 migration/검토 보고서 생성 |
| `config-version: "5.4.0_auto_migration"` | 자동 migration 사용. startup/reload마다 최신 같은 버전 번들 `config.yml`을 새 뼈대로 만들고 현재 값을 덮어쓴 뒤 migration report/diff 갱신 |
| `config-version: "5.4.0"` | 현재 버전의 자동 migration 중지. 같은 버전 migration/backfill을 건너뛰고 오래된 migration 안내 제거 |

이 표식은 **검토 여부가 아니라 자동 migration 사용 여부**를 뜻합니다.

```yaml
# 설정을 이미 확인했더라도 자동 migration을 계속 사용
config-version: "5.4.0_auto_migration"

# 같은 버전 자동 migration 중지
config-version: "5.4.0"
```

이후 실제 플러그인 버전 업그레이드가 발생하면 새 버전의 `_auto_migration` 상태로 다시 들어갑니다.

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

- `config-version`
- `migration fragment`
- `update-check`

실시간 변경을 지원하는 값은 Web Admin Settings에서, 기동/배포 관련 값은 `config.yml`에서 관리합니다. UI에서 버튼을 숨기는 것은 서버 권한 검증을 대체하지 않습니다.

## 동작 방식

- config 마이그레이션과 저장 데이터 마이그레이션은 별개입니다.
- 프런트 자산은 source fragment에서 재생성되며 adapter는 시작/리로드 시 static 파일을 다시 설치할 수 있습니다.

KWC는 가능한 범위에서 운영자 값을 보존하며 설정/데이터를 앞으로 마이그레이션합니다. 안전하게 추정할 수 없는 값은 migration fragment로 남깁니다. 구 companion plugin의 런타임 의존성 제거와 데이터 마이그레이션은 별개로 다룹니다.

## 문제 해결

- 업데이트 후 구 frontend처럼 보이면 proxy/browser cache와 adapter asset 교체를 확인하세요.
- 정확한 기본값은 실행 중인 빌드에 포함된 config를 기준으로 하세요.

---

← [HTTPS 및 웹 호스팅](14-https-hosting.md) · [문서 홈](README.md) · [문제 해결](16-troubleshooting.md) →
