// KWC 파일 안내 / KWC file guide
// 5.3.3 오프라인 Help endpoint와 frontend 연결, 안전한 HTML 표시 정책을 source-level로 고정한다.
// Source-level regression for the 5.3.3 offline Help endpoint, frontend wiring, and safe HTML display policy.
// 네트워크 연결 없는 Help가 GitHub URL에 다시 의존하거나 raw Markdown을 HTML로 주입하는 회귀를 막는다.
// Prevents regressions that reintroduce GitHub dependency or inject raw Markdown as HTML.

const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let assertions = 0;
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
function check(v,m){assertions++;if(!v)throw new Error(`FAIL: ${m}`)}
function has(t,n,m){check(t.includes(n),m)}
function notHas(t,n,m){check(!t.includes(n),m)}

const server = read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
const help = read('kwc-core/src/main/java/dev/kokoto/webchat/LocalHelpDocs.java');
const html = read('kwc-core/src/main/java/dev/kokoto/webchat/LocalHelpHtml.java');
const ui = read('frontend/inner/140-group-management.js');
const translating = read('kwc-standalone-frontend/src/main/resources/help-docs/TRANSLATING.md');

has(server, 'p + "/help", this::handleLocalHelp', 'local Help HTTP endpoint registered');
has(server, 'LocalHelpDocs.installTranslationTemplate', 'startup refreshes English translation template');
has(server, 'LocalHelpHtml.render(resolved.markdown(), requested)', 'Markdown is rendered as safe semantic HTML before browser display');
has(server, 'Content-Security-Policy', 'local Help sets CSP');
has(server, 'default-src \'none\'', 'local Help CSP denies external resources');
has(server, 'LocalHelpHtml.onlineDocumentationUrl', 'local Help offers matching online documentation navigation');
has(server, 'LocalHelpHtml.onlineWikiUrl', 'local Help offers online Wiki navigation');
has(server, 'localDocumentationUrlForGame', 'game-side docs can use local Help URL');
has(ui, 'apiBase + "/help?lang="', 'Web Help uses same-server API endpoint');
notHas(ui, 'github.com/KOKOTO-DEV/KOKOTO-WebChat/blob/main/docs/', 'Web Help opens local Help first rather than requiring GitHub');
has(html, 'LocalHelpDocs.PAGES.contains(target)', 'renderer rewrites only canonical internal documentation pages');
has(html, 'target=\\"_blank\\" rel=\\"noopener noreferrer\\"', 'renderer protects external links');
has(html, 'appendEscapedChar', 'renderer escapes raw/custom HTML text');
has(help, 'customLocaleDirectory', 'custom locale directory supported');
has(help, 'Files.isSymbolicLink', 'custom docs reject symlink path components');
has(help, '2L * 1024L * 1024L', 'custom page size is bounded');
has(help, 'RESOURCE_ROOT + "en/"', 'unsupported/missing pages fall back to bundled English');
has(translating, 'docs/_template/en/', 'translation guide identifies generated English template');
has(translating, 'server custom locale -> bundled official locale -> bundled English fallback', 'translation guide states resolution order');

console.log(`KWC_533_OFFLINE_HELP_SOURCE_PASS assertions=${assertions}`);
