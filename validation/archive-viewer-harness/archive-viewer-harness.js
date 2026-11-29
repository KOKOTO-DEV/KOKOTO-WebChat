const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'frontend/inner/130-group-rooms-archive.js'), 'utf8');
let n = 0;
function check(cond, msg) { if (!cond) { console.error('FAIL:', msg); process.exit(1); } n++; }
check(src.includes('function createArchiveRenderContext(archive)'), 'archive render context missing');
check(src.includes('const messageIndex = new Map();'), 'reply index map missing');
check(src.includes('messageIndex.get(replyId)'), 'reply lookup is not indexed');
check(src.includes('function renderConversationArchiveIncrementally(archive, wrap)'), 'incremental viewer render missing');
check(src.includes('appendArchiveRenderSlice') || src.includes('const batchSize = 64;'), 'bounded archive render slice missing');
check(src.includes('nextArchiveRenderTurn(renderSlice)') || src.includes('nextArchiveRenderTurn(renderBatch)'), 'archive render does not yield between slices');
check(src.includes('wrap.dataset.kwcArchiveRenderGeneration = "closed"'), 'close does not cancel pending archive render');
check(src.includes('if (wrap.isConnected) wrap.remove();'), 'close does not remove viewer safely');
check(src.includes('imageLoading:"lazy"'), 'viewer images are not lazy-loaded');
check(src.includes('archiveMessageHtml(context.messages[index], archive, renderState, "eager")') || src.includes('imageLoading:"eager"'), 'PDF images are not eager-loaded');
check(src.includes('renderArchivePdfMessagesIncrementally') || src.includes('const printContext = createArchiveRenderContext(archive);'), 'PDF does not render from archive snapshot');
check(!src.includes('const sourceViewer = sourceWrap.querySelector(".kwc-archive-viewer")'), 'PDF still clones current viewer DOM');
check(src.includes('img.dataset.kwcArchiveImageHydrated === "1"'), 'archive image hydration dedupe missing');
for (const adapter of ['bluemap','dynmap','liveatlas','overviewer','pl3xmap','squaremap','unmined']) {
  const p = path.join(root, `kwc-adapter-${adapter}`, 'src/main/resources', adapter === 'bluemap' ? 'web' : adapter, 'chat.js');
  check(fs.existsSync(p), `${adapter} generated chat.js missing`);
  const js = fs.readFileSync(p, 'utf8');
  check(js.includes('renderConversationArchiveIncrementally'), `${adapter} bundle lacks archive fix`);
}
const standalone = fs.readFileSync(path.join(root, 'kwc-standalone-frontend/src/main/resources/standalone/chat.js'), 'utf8');
check(standalone.includes('renderConversationArchiveIncrementally'), 'standalone bundle lacks archive fix');
console.log(`KWC_533_ARCHIVE_VIEWER_PASS assertions=${n}`);
