const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'frontend/inner/80-pins-admin.js'), 'utf8');
let assertions = 0;
function ok(cond, msg) { assertions++; if (!cond) throw new Error(msg); }
ok(src.includes('const headerSave = content.closest(".kwc-admin-modal")?.querySelector("#kwc-admin-header-save");'), 'filter panel resolves shared header Save');
ok(src.includes('headerSave.classList.remove("kwc-hidden");'), 'filter panel reveals shared header Save');
ok(src.includes('headerSave.onclick = () => saveAdminSettingElements(content, "[data-setting-path]");'), 'filter header Save persists general filter settings');
ok(!src.includes('id="kwc-filter-settings-save"'), 'legacy inline general filter Save button removed');
ok(src.includes('id="kwc-filter-list-save"'), 'word-list editor local Save retained');
ok(src.includes('id="kwc-filter-rule-save"'), 'custom-rule editor local Save retained');
ok(src.includes('id="kwc-filter-result"'), 'general filter save result feedback retained');
const wrappers = [
  'kwc-adapter-bluemap/src/main/resources/web/chat.js',
  'kwc-adapter-dynmap/src/main/resources/dynmap/chat.js',
  'kwc-adapter-squaremap/src/main/resources/squaremap/chat.js',
  'kwc-adapter-overviewer/src/main/resources/overviewer/chat.js',
  'kwc-adapter-unmined/src/main/resources/unmined/chat.js',
  'kwc-standalone-frontend/src/main/resources/standalone/chat.js',
  'kwc-platform-fabric/src/main/resources/web/chat.js',
  'kwc-platform-neoforge/src/main/resources/web/chat.js'
].filter(p => fs.existsSync(path.join(root,p)));
ok(wrappers.length >= 6, 'expected generated wrappers found');
for (const rel of wrappers) {
  const text = fs.readFileSync(path.join(root, rel), 'utf8');
  const embeddedHandler = JSON.stringify('headerSave.onclick = () => saveAdminSettingElements(content, \"[data-setting-path]\");').slice(1,-1);
  ok(text.includes(embeddedHandler), `${rel}: filter header Save handler propagated`);
  ok(!text.includes('kwc-filter-settings-save'), `${rel}: inline filter settings Save absent`);
}
console.log(`KWC_533_FILTER_HEADER_SAVE_PASS assertions=${assertions} wrappers=${wrappers.length}`);
