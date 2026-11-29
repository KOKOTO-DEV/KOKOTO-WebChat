"""Current 5.4.0 source/docs contract checks. Not release certification."""
from pathlib import Path
import re
import yaml

root = Path(__file__).resolve().parents[1]
checks = 0
def require(condition, message):
    global checks
    checks += 1
    if not condition:
        raise AssertionError(message)

read = lambda p: (root / p).read_text(encoding='utf-8-sig')
source = read('frontend/inner/90-notifications.js')
require('new URL(reg.scope).href !== new URL(webPushScopeUrl()).href' in source, 'unsubscribe scope must match exactly')
require('notificationMessageActuallyExposed(el, boxRect) && item.id' in source, 'ack requires uncovered target')
require('/preferences/presentation' not in read('inner.js'), 'removed account API must not be called')
require('/preferences/presentation' not in read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java'), 'removed account route must not be registered')
for p in root.glob('kwc-*/src/main/resources/*/chat.js'):
    require('new URL(reg.scope).href !== new URL(scope).href' in p.read_text(encoding='utf-8'), f'parent unsubscribe guard {p}')

for locale in ('en', 'ko', 'ja', 'zh-CN'):
    for page in ('03-direct-messages.md', '11-moderation-permissions.md'):
        text = read(f'docs/{locale}/{page}')
        for obsolete in ('Account → Chat display and behavior', 'アカウント → チャットの表示と動作', '账号 → 聊天显示与操作', '계정 → 채팅 표시 및 동작'):
            require(obsolete not in text, f'obsolete panel in {locale}/{page}')
    require('KWC_BUILD_IDLE_TIMEOUT_SECONDS' in read(f'docs/{locale}/16-troubleshooting.md'), f'build operation docs {locale}')
    require('web-push.notification-title' in read(f'docs/{locale}/05-notifications.md'), f'push operation docs {locale}')

# Ignore code examples and external links; verify local manual/Wiki destinations.
for folder in [*(root/'docs'/x for x in ('en','ko','ja','zh-CN')), root/'wiki']:
    for p in folder.glob('*.md'):
        text = re.sub(r'```.*?```', '', p.read_text(encoding='utf-8'), flags=re.S)
        for target in re.findall(r'(?<!!)\[[^\]]*\]\(([^)]+)\)', text):
            if re.match(r'^[a-zA-Z][a-zA-Z0-9+.-]*:', target) or target.startswith('#'):
                continue
            target = target.split('#', 1)[0].split('?', 1)[0]
            if target:
                require((p.parent / target).exists(), f'broken manual link: {p.name} -> {target}')

notes = read('distribution/modrinth/RELEASE_NOTES_5.4.0.md')
require(notes == read('distribution/curseforge/CHANGELOG_5.4.0.md'), 'distribution note parity')
require('per-account preferences for retention' not in notes, 'release notes must describe administrator control')
require('already existed in 5.3.3' in notes, 'existing acknowledgement must not be announced as new')
print(f'KWC_540_FINAL_SOURCE_REVIEW_PASS checks={checks}')
