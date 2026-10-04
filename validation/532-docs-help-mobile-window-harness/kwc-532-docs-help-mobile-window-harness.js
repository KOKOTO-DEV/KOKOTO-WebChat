const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let assertions = 0;
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = rel => fs.existsSync(path.join(root, rel));
function check(value, message) { assertions++; if (!value) throw new Error(`FAIL: ${message}`); }
function has(text, needle, message) { check(text.includes(needle), message); }
function notHas(text, needle, message) { check(!text.includes(needle), message); }
function ordered(text, parts, message) {
  let last = -1;
  for (const part of parts) {
    const line = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`^${line}\\s*$`, "m").exec(text);
    const i = match ? match.index : -1;
    if (i < 0 || i <= last) throw new Error(`FAIL: ${message} (missing/out of order: ${part})`);
    last = i;
  }
  assertions++;
}

const frame = read('frontend/inner/30-reply-identity-frame.js');
const account = read('frontend/inner/140-group-management.js');
const core = read('kwc-core/src/main/java/dev/kokoto/webchat/GameCommandService.java');
const bukkit = read('kwc-platform-bukkit/src/main/java/dev/kokoto/webchat/KwcCommand.java');

// Web Help entry point: it lives beside Profile in the account/user-settings modal
// and follows the currently selected Web UI language.
has(account, 'id="kwc-account-profile-open"', 'account modal keeps Profile button');
has(account, 'id="kwc-account-help-open"', 'account modal renders Help beside Profile');
check(account.indexOf('id="kwc-account-help-open"') > account.indexOf('id="kwc-account-profile-open"'), 'Help follows Profile in account modal');
has(account, 'function documentationLocaleForUi()', 'Web Help preserves a safe UI locale for local/custom documentation');
has(account, 'state.selectedLanguage || localStorage.getItem("kwc.language")', 'Web Help follows current UI language preference');
has(account, 'return apiBase + "/help?lang=" + encodeURIComponent(documentationLocaleForUi());', 'Web Help opens same-server offline Help endpoint');
has(account, 'helpOpen.onclick = openLocalizedDocumentation;', 'Help button is wired to docs opener');

// R10 must not introduce a forced browser refresh policy.
notHas(account, 'location.reload()', 'account/help work does not force browser reload');
notHas(frame, 'location.reload()', 'mobile keyboard work does not force browser reload');

// Embedded mobile keyboard geometry preserves the user's resized map/add-on window.
has(frame, 'const fitRememberedFrameToVisibleViewport = visible => {', 'keyboard guard has preserved-size frame-fit helper');
has(frame, 'Math.min(Number(base.width) || 1, Number(visible.width) || 1)', 'keyboard guard never expands smaller saved width');
has(frame, 'Math.min(Number(base.height) || 1, Number(visible.height) || 1)', 'keyboard guard never expands smaller saved height');
has(frame, 'const fitted = fitRememberedFrameToVisibleViewport(visible);', 'keyboard guard applies preserved geometry');
notHas(frame, 'frame.style.setProperty("width", visible.width + "px"', 'keyboard focus no longer forces full visible width');
notHas(frame, 'frame.style.setProperty("height", visible.height + "px"', 'keyboard focus no longer forces full visible height');
has(frame, 'restoreFrame();', 'keyboard guard restores original inline frame geometry');

// Game documentation commands remain reachable even while KWC is disabled.
has(core, 'if (sub.equals("docs")) return docs(sender, tail, false);', '/kchat docs bypasses normal feature-enable guard');
has(core, 'if (sub.equals("wiki")) return docs(sender, tail, true);', '/kchat wiki bypasses normal feature-enable guard');
has(core, 'Set.of("ko","kr","ko-kr","korean","한국어")', 'Korean aliases supported');
has(core, 'Set.of("ja","jp","ja-jp","japanese","日本語")', 'Japanese aliases supported');
has(core, 'Set.of("zh","cn","zh-cn","chinese","中文","简体中文")', 'Chinese aliases supported');
has(core, 'server.localDocumentationUrlForGame(language)', 'docs command prefers local Help when a public API URL is configured');
has(core, 'DOCUMENTATION_REPOSITORY + "/blob/main/docs/" + lang + "/README.md"', 'docs command retains online fallback when no public local URL can be formed');
has(core, 'if (wikiRequested && (lang.isBlank() || lang.equals("en"))) return DOCUMENTATION_WIKI;', 'bare/English wiki targets English Wiki');
has(bukkit, '!"docs".equals(sub) && !"wiki".equals(sub)', 'Bukkit disabled guard allows documentation commands');
has(bukkit, 'config != null && !config.pluginEnabled', 'Bukkit retains disabled-mode command gate');
has(bukkit, 'out.addAll(gameCommands.suggest(sharedSender(sender), String.join(" ", args)));', 'Bukkit delegates docs/wiki language completion even through command gating');
has(bukkit, 'case "docs":', 'Bukkit routes docs command');
has(bukkit, 'case "wiki":', 'Bukkit routes wiki command');

for (const [file, helpLabel] of [['en-US','Help'], ['ko-KR','도움말'], ['ja-JP','ヘルプ'], ['zh-CN','帮助']]) {
  const lang = read(`kwc-platform-bukkit/src/main/resources/lang/${file}.yml`);
  has(lang, 'helpButton:', `${file} localizes Help button`);
  has(lang, helpLabel, `${file} contains localized Help label`);
  has(lang, 'helpDocs:', `${file} has docs command help`);
  has(lang, 'helpWiki:', `${file} has wiki command help`);
  has(lang, 'docsLink:', `${file} has docs response`);
  has(lang, 'wikiLink:', `${file} has wiki response`);
}

// Clean feature-first docs. The four localized trees must be identical by filename,
// installation must be first, and every feature page must descend from use to
// operation/settings to implementation to troubleshooting.
const docFiles = [
  '01-installation.md','02-public-chat.md','03-direct-messages.md','04-group-chat.md',
  '05-notifications.md','06-search-replies-pins.md','07-profiles-presence-blocking.md',
  '08-reactions-emojis.md','09-file-uploads.md','10-events.md','11-moderation-permissions.md',
  '12-standalone-adapters.md','13-relay-multi-server.md','14-https-hosting.md',
  '15-upgrades-migration.md','16-troubleshooting.md','17-reference.md'
];
const langs = {
  en: ['## How to use','## Settings / operation','## How it works','## Troubleshooting'],
  ko: ['## 사용 방법','## 설정 / 운영','## 동작 방식','## 문제 해결'],
  ja: ['## 使い方','## 設定 / 運用','## 動作の仕組み','## トラブルシューティング'],
  'zh-CN': ['## 使用方法','## 设置 / 运维','## 工作原理','## 故障排除']
};
for (const [lang, sectionOrder] of Object.entries(langs)) {
  const dir = path.join(root, 'docs', lang);
  const actual = fs.readdirSync(dir).filter(n => n.endsWith('.md')).sort();
  const expected = ['README.md', ...docFiles].sort();
  check(JSON.stringify(actual) === JSON.stringify(expected), `${lang} docs tree contains only the canonical feature set`);
  const index = read(`docs/${lang}/README.md`);
  check(index.indexOf('(01-installation.md)') >= 0, `${lang} index links installation`);
  let last = -1;
  for (const file of docFiles) {
    const marker = `(${file})`;
    const i = index.indexOf(marker);
    check(i >= 0, `${lang} index links ${file}`);
    check(i > last, `${lang} index preserves canonical importance/order for ${file}`);
    last = i;
    const page = read(`docs/${lang}/${file}`);
    check(/^#\s+\S/m.test(page), `${lang}/${file} has title`);
    ordered(page, sectionOrder, `${lang}/${file} follows use -> settings -> architecture -> troubleshooting`);
  }
}

// The English Wiki mirrors the same feature order instead of user/operator silos.
const wikiPages = [
  'Installation','Public-Chat','Direct-Messages','Group-Chat','Notifications-Web-Push',
  'Search-Replies-Pins','Profiles-Presence-Blocking','Reactions-Emoji','File-Uploads-Media',
  'Events','Moderation-Permissions','Standalone-Adapters-PiP','Relay-Multi-Server',
  'HTTPS-Web-Hosting','Upgrades-Migration','Troubleshooting','Reference'
];
const wikiHome = read('wiki/Home.md');
const wikiSidebar = read('wiki/_Sidebar.md');
for (const page of wikiPages) {
  check(exists(`wiki/${page}.md`), `Wiki page ${page} exists`);
  has(wikiHome, `|${page}]]`, `Wiki Home links ${page}`);
  has(wikiSidebar, `|${page}]]`, `Wiki sidebar links ${page}`);
}
notHas(wikiSidebar, '## User', 'Wiki no longer splits by User role');
notHas(wikiSidebar, '## Operator', 'Wiki no longer splits by Operator role');
for (const page of wikiPages) {
  const body = read(`wiki/${page}.md`);
  ordered(body, ['## How to use','## Settings / operation','## How it works','## Troubleshooting'], `Wiki ${page} follows feature-first depth order`);
}

// Old fragmented user/operator/config documents are intentionally gone.
const legacy = [
  'USER_MANUAL.md','USER_GUIDE.md','CONFIGURATION.md','TECHNICAL_REFERENCE.md','SERVER_RELAY.md',
  'INSTALLATION_OPERATIONS.md','INSTALL_TROUBLESHOOTING.md','REACTIONS.md','UPLOAD_SECURITY.md',
  'STANDALONE_REVIEW.md','NGINX_HTTPS.md','CADDY_HTTPS.md'
];
for (const lang of Object.keys(langs)) for (const file of legacy) check(!exists(`docs/${lang}/${file}`), `legacy fragmented doc removed: ${lang}/${file}`);

// Bundled offline Help resources must stay byte-identical to the canonical docs trees.
for (const lang of Object.keys(langs)) {
  for (const file of ['README.md', ...docFiles]) {
    const canonical = read(`docs/${lang}/${file}`);
    const bundled = read(`kwc-standalone-frontend/src/main/resources/help-docs/${lang}/${file}`);
    check(canonical === bundled, `offline Help resource matches canonical docs: ${lang}/${file}`);
  }
}
has(read('kwc-standalone-frontend/src/main/resources/help-docs/TRANSLATING.md'), 'docs/_template/en/', 'offline Help ships custom-translation instructions');

for (const [readme, lang] of [['README.md','en'],['README_KO.md','ko'],['README_JA.md','ja'],['README_ZH_CN.md','zh-CN']]) {
  const top = read(readme);
  has(top, `docs/${lang}/README.md`, `${readme} points to localized docs home`);
  has(top, 'https://github.com/KOKOTO-DEV/KOKOTO-WebChat/wiki', `${readme} points to English Wiki`);
  has(top, '/kchat docs [en|ko|ja|zh]', `${readme} documents docs command`);
}

console.log(`KWC_532_DOCS_HELP_MOBILE_WINDOW_PASS assertions=${assertions}`);
