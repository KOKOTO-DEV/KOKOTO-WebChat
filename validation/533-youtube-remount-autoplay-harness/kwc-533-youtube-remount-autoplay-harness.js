const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'frontend/inner/10-text-media-api.js'), 'utf8');
let assertions = 0;
function ok(cond, msg) { assertions++; if (!cond) { console.error('FAIL:', msg); process.exit(1); } }

ok(src.includes('const explicitOpenEmbed = safeYouTubeEmbedUrl(youtubeEmbedUrl(id, shouldAutoplay, isShorts));'), 'explicit user-open embed may honor autoplay setting');
ok(src.includes('const passiveEmbed = safeYouTubeEmbedUrl(youtubeEmbedUrl(id, false, isShorts));'), 'passive/remount embed must force autoplay off');
ok(/rememberedOpen[\s\S]*currentlyOpen[\s\S]*src="\$\{esc\(passiveEmbed\)\}"/.test(src), 'remembered/currently-open remount path uses passive embed');
ok(src.includes('data-youtube-embed="${esc(explicitOpenEmbed)}"'), 'clickable card carries explicit-open embed');
ok(!/if \(state\.config\.youtubeClickToLoad === false \|\| rememberedOpen \|\| currentlyOpen\)[\s\S]{0,800}src="\$\{esc\(explicitOpenEmbed\)\}"/.test(src), 'passive expanded render never uses autoplay-capable embed');

ok(!/<video[^>]*\sautoplay(?:\s|=|>)/i.test(src), 'native video preview markup does not opt into autoplay');
const publicVirtual = fs.readFileSync(path.join(root, 'frontend/inner/50-public-history-virtual-scroll.js'), 'utf8');
const privateCore = fs.readFileSync(path.join(root, 'frontend/inner/110-auth-dm-core.js'), 'utf8');
ok((publicVirtual.match(/media\.play\(\)/g) || []).length === 1, 'public native video play() is limited to explicit load-card click path');
ok((privateCore.match(/media\.play\(\)/g) || []).length === 1, 'private native video play() is limited to explicit load-card click path');

const generated = [
  'kwc-adapter-bluemap/src/main/resources/web/chat.js',
  'kwc-adapter-dynmap/src/main/resources/dynmap/chat.js',
  'kwc-adapter-liveatlas/src/main/resources/liveatlas/chat.js',
  'kwc-adapter-overviewer/src/main/resources/overviewer/chat.js',
  'kwc-adapter-pl3xmap/src/main/resources/pl3xmap/chat.js',
  'kwc-adapter-squaremap/src/main/resources/squaremap/chat.js',
  'kwc-adapter-unmined/src/main/resources/unmined/chat.js',
  'kwc-standalone-frontend/src/main/resources/standalone/chat.js'
];
for (const rel of generated) {
  const text = fs.readFileSync(path.join(root, rel), 'utf8');
  ok(text.includes('const passiveEmbed = safeYouTubeEmbedUrl(youtubeEmbedUrl(id, false, isShorts));'), rel + ' includes passive autoplay-off remount logic');
}
console.log(`KWC_533_YOUTUBE_REMOUNT_AUTOPLAY_PASS assertions=${assertions}`);
