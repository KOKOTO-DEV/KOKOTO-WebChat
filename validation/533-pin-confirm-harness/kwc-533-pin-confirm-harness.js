const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
let assertions = 0;
function ok(cond, msg) { assertions++; if (!cond) throw new Error(msg); }
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
const pins = read('frontend/inner/80-pins-admin.js');
ok(/async function pinGroupMessage\(messageId\)[\s\S]*?confirmPlain\(t\("alert\.confirmPin", "Pin this message\?"\)\)[\s\S]*?\/group\/pin-message/.test(pins), 'group pin must confirm before API');
ok(/async function pinMessage\(id\)[\s\S]*?confirmPlain\(t\("alert\.confirmPin", "Pin this message\?"\)\)[\s\S]*?\/admin\/pin-message/.test(pins), 'public pin must confirm before API');
ok(/async function unpinGroupMessage\(pinId\)[\s\S]*?confirmPlain\(t\("alert\.confirmUnpin", "Unpin this message\?"\)\)[\s\S]*?\/group\/unpin-message/.test(pins), 'group unpin must confirm before API');
ok(/async function unpinMessage\(pinId\)[\s\S]*?confirmPlain\(t\("alert\.confirmUnpin", "Unpin this message\?"\)\)[\s\S]*?\/admin\/unpin-message/.test(pins), 'public unpin must confirm before API');
const expected = {
  'en-US.yml': ['confirmPin: Pin this message?', 'confirmUnpin: Unpin this message?'],
  'ko-KR.yml': ['confirmPin: 이 메시지를 고정하시겠습니까?', 'confirmUnpin: 이 메시지의 고정을 해제하시겠습니까?'],
  'ja-JP.yml': ['confirmPin: このメッセージを固定しますか？', 'confirmUnpin: このメッセージの固定を解除しますか？'],
  'zh-CN.yml': ['confirmPin: 要置顶这条消息吗？', 'confirmUnpin: 要取消置顶这条消息吗？']
};
for (const [name, phrases] of Object.entries(expected)) {
  for (const phrase of phrases) ok(read('kwc-platform-bukkit/src/main/resources/lang/' + name).includes(phrase), `${name} confirmation missing: ${phrase}`);
}
const inner = read('inner.js');
ok((inner.match(/alert\.confirmPin/g) || []).length >= 2, 'generated inner.js must contain both pin confirmation paths');
ok((inner.match(/alert\.confirmUnpin/g) || []).length >= 2, 'generated inner.js must contain both unpin confirmation paths');
const wrappers = [
  'kwc-adapter-bluemap/src/main/resources/web/chat.js',
  'kwc-adapter-dynmap/src/main/resources/dynmap/chat.js',
  'kwc-adapter-liveatlas/src/main/resources/liveatlas/chat.js',
  'kwc-adapter-overviewer/src/main/resources/overviewer/chat.js',
  'kwc-adapter-pl3xmap/src/main/resources/pl3xmap/chat.js',
  'kwc-adapter-squaremap/src/main/resources/squaremap/chat.js',
  'kwc-adapter-unmined/src/main/resources/unmined/chat.js',
  'kwc-standalone-frontend/src/main/resources/standalone/chat.js'
].filter(rel => fs.existsSync(path.join(root, rel)));
ok(wrappers.length >= 1, 'at least one generated wrapper expected');
for (const rel of wrappers) {
  ok(read(rel).includes('alert.confirmPin'), `${rel} missing generated pin confirmation`);
  ok(read(rel).includes('alert.confirmUnpin'), `${rel} missing generated unpin confirmation`);
}
console.log(`KWC_533_PIN_CONFIRM_PASS assertions=${assertions} wrappers=${wrappers.length}`);
