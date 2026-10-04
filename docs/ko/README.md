# KOKOTO WebChat 문서

설치부터 시작한 뒤 실제로 필요한 기능 문서로 이동하세요. 모든 기능 문서는 **사용 방법 → 설정 / 운영 → 동작 방식 → 문제 해결** 순서라 일반 사용자는 위쪽만, 운영자/개발자는 필요한 만큼 아래로 내려가 읽을 수 있습니다.

웹챗: **유저 설정 → 도움말**. KWC가 내장/사용자 Markdown을 일반 HTML 문서로 렌더링하고 문서 사이 링크도 로컬 Help 안에서 연결하므로 인터넷 없이 사용할 수 있습니다. 각 페이지의 위와 아래에는 같은 언어의 온라인 GitHub 문서와 영문 Wiki 링크도 표시됩니다. 게임: `/kchat docs ko`. Wiki: `/kchat wiki`.

다른 언어를 추가하려면 자동 생성되는 `plugins/KOKOTO-WebChat/docs/_template/en/`을 `plugins/KOKOTO-WebChat/docs/<locale>/`(예: `docs/de/`)로 복사한 뒤 Markdown 파일을 번역하세요. 서버에 설치한 사용자 번역이 내장 문서보다 우선하며, 번역이 없는 언어는 내장 영문 문서로 fallback합니다.

1. [설치 및 첫 실행](01-installation.md)
2. [공개채팅](02-public-chat.md)
3. [DM](03-direct-messages.md)
4. [그룹채팅](04-group-chat.md)
5. [알림 및 Web Push](05-notifications.md)
6. [검색, 답글 및 고정](06-search-replies-pins.md)
7. [프로필, 접속 상태 및 차단](07-profiles-presence-blocking.md)
8. [반응 및 이모지](08-reactions-emojis.md)
9. [파일 업로드 및 미디어](09-file-uploads.md)
10. [이벤트](10-events.md)
11. [관리 및 권한](11-moderation-permissions.md)
12. [Standalone, 어댑터 및 PiP](12-standalone-adapters.md)
13. [Relay 및 다중 서버](13-relay-multi-server.md)
14. [HTTPS 및 웹 호스팅](14-https-hosting.md)
15. [업데이트 및 마이그레이션](15-upgrades-migration.md)
16. [문제 해결](16-troubleshooting.md)
17. [참조](17-reference.md)

---

GitHub: https://github.com/KOKOTO-DEV/KOKOTO-WebChat
