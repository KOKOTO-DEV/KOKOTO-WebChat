'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
let assertions = 0;
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function check(ok, msg) { assertions++; if (!ok) throw new Error(msg); }
function has(text, needle, msg) { check(text.includes(needle), `${msg} [missing: ${needle}]`); }
function no(text, needle, msg) { check(!text.includes(needle), `${msg} [unexpected: ${needle}]`); }
function sha(text) { return crypto.createHash('sha256').update(text).digest('hex'); }

// Required 5.3.2 validation matrix:
//   1) desktop map adapter + PiP
//   2) desktop Standalone + PiP
//   3) mobile map adapter (no mobile PiP requirement)
//   4) mobile Standalone (no mobile PiP requirement)
// Functional state/config must stay canonical; only host/window capability differs.

const bootstrap = read('frontend/inner/00-bootstrap-state.js');
has(bootstrap, 'const runtimePresentation = Object.freeze({', 'shared presentation identity exists');
has(bootstrap, 'mode: runtimeMode.pip ? "pip" : (runtimeMode.standalone ? "standalone" : "addon")', 'presentation identity has only PiP/Standalone/add-on host modes');
has(bootstrap, 'function presentationCapabilities()', 'shared presentation capability helper exists');
has(bootstrap, 'ownsRealtimeConnection: !pip', 'PiP mirrors opener transport instead of forking state');
has(bootstrap, 'ownsWebPushRegistration: !pip', 'PiP mirrors opener push ownership');
has(bootstrap, 'publicMinimizeBase: !pip', 'PiP does not expose public minimize');
has(bootstrap, 'privateMultiWindowBase: standalone && !pip', 'private multi-window is Standalone desktop capability only');
no(bootstrap, 'mobile:', 'canonical state has no separate mobile settings namespace');

const rootAuth = read('frontend/inner/40-root-auth.js');
has(rootAuth, 'if (presentation.addon) return true;', 'mobile/small adapter remains minimizable independent of iframe size');
has(rootAuth, 'return viewport.width >= minW && viewport.height >= minH;', 'Standalone minimize follows viewport capability');
has(rootAuth, 'documentPictureInPictureSupported()', 'PiP exposure follows browser host capability');

const games = read('frontend/inner/85-chat-games.js');
const upload = read('frontend/inner/70-emoji-upload-compose.js');
const admin = read('frontend/inner/80-pins-admin.js');
for (const [name, text] of [['Event/Poll', games], ['admin/emoji', admin]]) {
  for (const forbidden of ['state.isStandalone', 'state.isPip', 'state.isAddon', 'navigator.userAgentData.mobile']) {
    no(text, forbidden, `${name} feature behavior does not fork on presentation via ${forbidden}`);
  }
}
for (const forbidden of ['state.isStandalone', 'state.isAddon', 'navigator.userAgentData.mobile']) {
  no(upload, forbidden, `upload behavior does not fork on presentation via ${forbidden}`);
}
has(upload, 'if (state.isPip) return false;', 'upload fragment uses PiP only for host PiP-control capability, not separate upload semantics');
has(games, 'id="kwc-game-poll-multi"', 'Poll multi-select UI is shared');
has(games, 'const selectedPollOptions = new Set', 'Poll selections de-duplicate in shared UI');
has(admin, 'snapshotAdminEmojiSelection', 'Android-safe emoji snapshot is in shared admin UI');
has(games, 'game.recruitmentRolesHelp', 'Recruitment role-name guidance is shared');

const frame = read('frontend/inner/30-reply-identity-frame.js');
has(frame, 'resizable: !state.minimized && uiResizeEnabled()', 'adapter resize capability is disabled while minimized');
has(frame, 'handle.style.pointerEvents = hidden ? "none" : "auto"', 'Standalone hidden resize zones cannot intercept restore button clicks');

const wrappers = [
  'kwc-adapter-bluemap/src/main/resources/web/chat.js',
  'kwc-adapter-dynmap/src/main/resources/dynmap/chat.js',
  'kwc-adapter-liveatlas/src/main/resources/liveatlas/chat.js',
  'kwc-adapter-overviewer/src/main/resources/overviewer/chat.js',
  'kwc-adapter-pl3xmap/src/main/resources/pl3xmap/chat.js',
  'kwc-adapter-squaremap/src/main/resources/squaremap/chat.js',
  'kwc-adapter-unmined/src/main/resources/unmined/chat.js',
  'kwc-standalone-frontend/src/main/resources/standalone/chat.js'
];
const css = [
  'kwc-adapter-bluemap/src/main/resources/web/chat.css',
  'kwc-adapter-dynmap/src/main/resources/dynmap/chat.css',
  'kwc-adapter-liveatlas/src/main/resources/liveatlas/chat.css',
  'kwc-adapter-overviewer/src/main/resources/overviewer/chat.css',
  'kwc-adapter-pl3xmap/src/main/resources/pl3xmap/chat.css',
  'kwc-adapter-squaremap/src/main/resources/squaremap/chat.css',
  'kwc-adapter-unmined/src/main/resources/unmined/chat.css',
  'kwc-standalone-frontend/src/main/resources/standalone/chat.css'
];
const inner = read('inner.js');
for (const rel of wrappers) {
  const text = read(rel);
  const match = text.match(/^\s*const KWC_EMBEDDED_INNER_TEXT = (.*);$/m);
  check(!!match, `${rel} contains embedded inner.js`);
  check(JSON.parse(match[1]) === inner, `${rel} embeds canonical inner.js byte-for-byte`);
}
const cssTexts = css.map(read);
const cssHash = sha(cssTexts[0]);
cssTexts.forEach((text, i) => check(sha(text) === cssHash, `${css[i]} matches canonical presentation CSS`));

console.log(`KWC_532_PRESENTATION_MATRIX_PASS assertions=${assertions} cssSha256=${cssHash}`);
