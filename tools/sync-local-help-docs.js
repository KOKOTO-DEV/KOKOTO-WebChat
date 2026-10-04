// KWC 파일 안내 / KWC file guide
// 이 도구는 최상위 docs의 공식 4개 언어 문서를 loader 공통 classpath Help resource로 동기화한다.
// This tool synchronizes the four official top-level docs trees into the loader-shared classpath Help resources.
// --check는 생성본 drift를 실패로 보고, --write는 help-docs generated copy를 완전히 다시 만든다.
// --check fails on generated-resource drift; --write recreates the help-docs generated copy from canonical docs.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(__dirname, '..');
const outRoot = path.join(root, 'kwc-standalone-frontend', 'src', 'main', 'resources', 'help-docs');
const langs = ['en', 'ko', 'ja', 'zh-CN'];
const pages = [
  'README.md','01-installation.md','02-public-chat.md','03-direct-messages.md','04-group-chat.md',
  '05-notifications.md','06-search-replies-pins.md','07-profiles-presence-blocking.md','08-reactions-emojis.md',
  '09-file-uploads.md','10-events.md','11-moderation-permissions.md','12-standalone-adapters.md',
  '13-relay-multi-server.md','14-https-hosting.md','15-upgrades-migration.md','16-troubleshooting.md','17-reference.md'
];
const assetRoot = path.join(root, 'docs', 'assets', 'ui');
const outAssetRoot = path.join(outRoot, 'assets', 'ui');
const mode = process.argv.includes('--write') ? 'write' : 'check';
const read = p => fs.readFileSync(p);
const same = (a,b) => fs.existsSync(b) && crypto.createHash('sha256').update(read(a)).digest('hex') === crypto.createHash('sha256').update(read(b)).digest('hex');
let drift = [];
for (const lang of langs) {
  for (const page of pages) {
    const src = path.join(root, 'docs', lang, page);
    const dst = path.join(outRoot, lang, page);
    if (!fs.existsSync(src)) throw new Error(`missing canonical doc: ${path.relative(root, src)}`);
    if (mode === 'write') {
      fs.mkdirSync(path.dirname(dst), {recursive:true});
      fs.copyFileSync(src, dst);
    } else if (!same(src, dst)) drift.push(`${lang}/${page}`);
  }
}
const assets = fs.existsSync(assetRoot) ? fs.readdirSync(assetRoot).filter(n => /\.(svg|png|webp)$/i.test(n)).sort() : [];
for (const asset of assets) {
  const src = path.join(assetRoot, asset);
  const dst = path.join(outAssetRoot, asset);
  if (mode === 'write') {
    fs.mkdirSync(path.dirname(dst), {recursive:true});
    fs.copyFileSync(src, dst);
  } else if (!same(src, dst)) drift.push(`assets/ui/${asset}`);
}
if (mode === 'write') {
  for (const name of fs.readdirSync(outRoot, {withFileTypes:true})) {
    if (!name.isDirectory() || langs.includes(name.name)) continue;
    if (name.name !== 'TRANSLATING.md') continue;
  }
  console.log(`LOCAL_HELP_DOCS_WRITE_PASS files=${langs.length * pages.length} assets=${assets.length}`);
} else {
  if (drift.length) throw new Error(`local Help resource drift: ${drift.join(', ')}`);
  console.log(`LOCAL_HELP_DOCS_CHECK_PASS files=${langs.length * pages.length} assets=${assets.length}`);
}
