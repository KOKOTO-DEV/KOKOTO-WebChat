const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let assertions = 0;
function check(v, m) { assertions++; if (!v) throw new Error(`FAIL: ${m}`); }
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }

const langs = ['en', 'ko', 'ja', 'zh-CN'];
const docSets = {};
for (const lang of langs) {
  const dir = path.join(root, 'docs', lang);
  docSets[lang] = fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort();
}
for (const lang of langs.slice(1)) {
  check(JSON.stringify(docSets[lang]) === JSON.stringify(docSets.en), `docs/${lang} filename set matches English`);
}
for (const file of docSets.en) {
  const shapes = {};
  for (const lang of langs) {
    shapes[lang] = read(`docs/${lang}/${file}`).split(/\r?\n/)
      .map(line => /^(#{1,6})\s+/.exec(line))
      .filter(Boolean).map(m => m[1].length).sort();
  }
  for (const lang of langs.slice(1)) {
    check(JSON.stringify(shapes[lang]) === JSON.stringify(shapes.en), `${file} heading-level structure matches in ${lang}`);
  }
}

function yamlPaths(rel) {
  const lines = read(rel).split(/\r?\n/);
  const stack = [];
  const out = new Set();
  for (const line of lines) {
    if (!line.trim() || /^\s*#/.test(line) || /^\s*-\s/.test(line)) continue;
    const m = /^(\s*)([^:#][^:]*):(?:\s*(.*))?$/.exec(line);
    if (!m) continue;
    const indent = m[1].replace(/\t/g, '  ').length;
    let key = m[2].trim();
    if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) key = key.slice(1, -1);
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const full = [...stack.map(x => x.key), key].join('.');
    const value = (m[3] || '').trim();
    if (value && value !== '|' && value !== '>') out.add(full);
    else stack.push({indent, key});
  }
  return out;
}
const langFiles = ['en-US', 'ko-KR', 'ja-JP', 'zh-CN'];
const keySets = Object.fromEntries(langFiles.map(l => [l, yamlPaths(`kwc-platform-bukkit/src/main/resources/lang/${l}.yml`)]));
const enKeys = [...keySets['en-US']].sort();
check(enKeys.length === 1270, `English i18n key count is 1270 (got ${enKeys.length})`);
for (const lang of langFiles.slice(1)) {
  check(JSON.stringify([...keySets[lang]].sort()) === JSON.stringify(enKeys), `${lang} i18n key parity`);
}
for (const key of ['web.alert.confirmPin','web.alert.confirmUnpin','web.preferences.notifyKeywordsHelp','web.preferences.notifyTypesHelp']) {
  for (const lang of langFiles) check(keySets[lang].has(key), `${lang} contains ${key}`);
}

const changelog = read('CHANGELOG.md');
check(!/[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(changelog), 'CHANGELOG.md contains English prose only');
check(!/[\ufffd]|Ã|Â|â€|┬À/.test(changelog), 'CHANGELOG.md has no replacement/mojibake markers');

const releaseNotesM = read('distribution/modrinth/RELEASE_NOTES_5.3.3.md');
const releaseNotesC = read('distribution/curseforge/CHANGELOG_5.3.3.md');
check(releaseNotesM === releaseNotesC, 'Modrinth/CurseForge 5.3.3 release notes are byte-identical');
check(releaseNotesM.includes('finalized 5.3.2'), 'release notes explicitly compare against finalized 5.3.2');
check(releaseNotesM.includes('48 artifacts'), 'release notes declare 48 artifacts');
check(releaseNotesM.includes('Forge 66.0.3'), 'release notes document Forge 26.3 exact pin');
check(releaseNotesM.includes('Mobile visible-target') || releaseNotesM.includes('mobile `visualViewport`'), 'release notes include mobile notification visibility fix');

const currentReleaseFiles = [
  'README.md','README_KO.md','README_JA.md','README_ZH_CN.md',
  'distribution/DISTRIBUTION_METADATA_5.3.3.md',
  'distribution/GITHUB_UPLOAD_MESSAGE_5.3.3.txt',
  'distribution/modrinth/DESCRIPTION.md','distribution/curseforge/DESCRIPTION.md',
  'kwc-platform-fabric/README.md','kwc-platform-neoforge/README.md','kwc-adapter-bluemap-api/README.md','kwc-adapter-bluemap/README.md'
];
for (const rel of currentReleaseFiles) {
  const t = read(rel);
  check(!/47[- ]artifact|47 deployable|exactly 47|all 16 Forge targets|16 个 Forge target/.test(t), `${rel} has no stale 47-target/Forge-16 release wording`);
}
check(read('README.md').includes('all 17 Forge targets'), 'English README build instructions use Forge 17');
check(read('README_ZH_CN.md').includes('17 个 Forge target'), 'Chinese README build instructions use Forge 17');
check(read('kwc-platform-fabric/README.md').includes('48-artifact release validator'), 'Fabric README uses 48-artifact validator');
check(read('kwc-platform-neoforge/README.md').includes('48-artifact release validator'), 'NeoForge README uses 48-artifact validator');
check(read('kwc-adapter-bluemap-api/README.md').includes('Forge 26.1.2/26.2/26.3'), 'BlueMap API README includes Forge 26.3');

for (const lang of langs) {
  for (const file of docSets[lang]) {
    const t = read(`docs/${lang}/${file}`);
    check(!t.includes('ui-mock/'), `docs/${lang}/${file} has no ui-mock reference`);
    check(!t.includes('下图基于默认布局绘制，并非实际截图'), `docs/${lang}/${file} has no obsolete mock-screen notice`);
  }
}
for (const file of fs.readdirSync(path.join(root, 'wiki')).filter(f => f.endsWith('.md'))) {
  check(!read(`wiki/${file}`).includes('ui-mock/'), `wiki/${file} has no ui-mock reference`);
}

function checkLinks(baseRel) {
  const abs = path.join(root, baseRel);
  const t = fs.readFileSync(abs, 'utf8');
  const rx = /!?\[[^\]]*\]\(([^)]+)\)/g;
  let m;
  while ((m = rx.exec(t))) {
    let target = m[1].trim().replace(/^<|>$/g, '');
    if (!target || target.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    target = target.split('#')[0].split('?')[0];
    if (!target) continue;
    const resolved = path.resolve(path.dirname(abs), decodeURIComponent(target));
    check(fs.existsSync(resolved), `${baseRel} local link exists: ${target}`);
  }
}
for (const lang of langs) for (const file of docSets[lang]) checkLinks(`docs/${lang}/${file}`);
for (const file of fs.readdirSync(path.join(root, 'wiki')).filter(f => f.endsWith('.md'))) checkLinks(`wiki/${file}`);

const localHelpRoot = path.join(root, 'kwc-standalone-frontend/src/main/resources/help-docs');
for (const lang of langs) {
  for (const file of docSets[lang]) {
    check(fs.existsSync(path.join(localHelpRoot, lang, file)), `offline Help contains ${lang}/${file}`);
    check(fs.readFileSync(path.join(localHelpRoot, lang, file), 'utf8') === read(`docs/${lang}/${file}`), `offline Help synchronized ${lang}/${file}`);
  }
}

console.log(`KWC_533_RELEASE_DOCS_PASS assertions=${assertions} docs=${docSets.en.length} i18n=${enKeys.length} matrix=48`);
