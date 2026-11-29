// Exercises real KWC 5.3.4 UI functions with lightweight DOM stand-ins.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const root = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'frontend/inner/80-pins-admin.js'), 'utf8');
function slice(start, end) {
  const a = src.indexOf('  function ' + start + '(');
  const b = src.indexOf(end, a + 1);
  assert(a >= 0 && b > a, `Cannot locate ${start}`);
  return src.slice(a, b);
}
const helperFns = slice('pinnedCountDisplayMode', '  function renderGroupPinnedBar()');
const groupFn = slice('renderGroupPinnedBar', '  async function loadGroupPins(');
const publicFn = slice('renderPinnedBar', '  function renderPinnedItem(');

function element() {
  const e = {
    innerHTML: '', textContent: '', title: '', children: [], style: {},
    classList: {toggle() {}, remove() {}, add() {}},
    append(...nodes) {this.children.push(...nodes);},
    getBoundingClientRect() {return {width: 372};}
  };
  return e;
}

let checks = 0;
for (const [mode, msg, header] of [
  ['MESSAGE', true, false],
  ['TITLE', false, true],
  ['BOTH', true, true],
  ['NONE', false, false],
  ['invalid', true, false],
]) {
  const ids = new Map();
  for (const id of ['kwc-root', 'kwc-pinned-bar', 'kwc-pinned-open', 'kwc-pinned-label', 'kwc-search-open', 'kwc-group-pinned-bar', 'kwc-group-pinned-open', 'kwc-group-pinned-label']) ids.set(id, element());
  const modalTitle = element();
  const state = {config:{pinnedCountDisplay:mode}, pins:Array.from({length:6}, (_,i)=>({body:'msg-'+i})), pinsEnabled:true, minimized:false, groupPins: Array.from({length:6}, (_,i)=>({body:'msg-'+i})), groupPinsEnabled:true, groupActiveRoomId:'room', groupAuditMode:false};
  const context = {
    state,
    document:{getElementById:(id)=>ids.get(id)||null, createElement:()=>element(),querySelector:(sel)=>sel.includes('kwc-pinned-modal')?modalTitle:null},
    window:{innerWidth:372},
    esc:s=>String(s), t:(_,s)=>s,
    fmt:(key, def, args)=>def.replace(/\{(\w+)\}/g,(_,k)=>args[k]),
    renderCustomEmojiTokens:s=>String(s),
    installCustomEmojiImageRecovery:()=>{},
    applyPinnedBarEmojiSizing:()=>{},
    canViewPinnedMessages:()=>true,
    searchEnabled:()=>true,
    guestChatHidden:()=>false,
    pinnedTitle:pin=>pin.body,
    groupPinnedTitle:pin=>pin.body,
    pinnedTooltip:pin=>pin.body,
  };
  vm.createContext(context);
  vm.runInContext(helperFns+groupFn+publicFn,context);
  assert.strictEqual(context.showPinnedCountInMessage(),msg,mode+' message visibility');checks++;
  assert.strictEqual(context.showPinnedCountInTitle(),header,mode+' title visibility');checks++;
  assert.strictEqual(context.pinnedModalTitleHtml(6),header?'Pinned messages <span class="kwc-pinned-title-count">(6)</span>':'Pinned messages',mode+' title value');checks++;
  context.updatePinnedModalTitle('kwc-pinned-modal',5);
  assert.strictEqual(modalTitle.innerHTML,header?'Pinned messages <span class="kwc-pinned-title-count">(5)</span>':'Pinned messages',mode+' live update');checks++;
  context.renderPinnedBar();
  const pb=ids.get('kwc-pinned-label');
  const hasRemainder=pb.children.some(c=>String(c.textContent).includes('5'));
  assert.strictEqual(hasRemainder,msg,mode+' public bar remainder');checks++;
  context.renderGroupPinnedBar();
  const gb=ids.get('kwc-group-pinned-label');
  const groupRemainder=gb.children.some(c=>String(c.textContent).includes('5'));
  assert.strictEqual(groupRemainder,msg,mode+' group bar remainder');checks++;
  assert.strictEqual((pb.title||'').includes('5'),msg,mode+' public hover no hidden count');checks++;
  assert.strictEqual((gb.title||'').includes('5'),msg,mode+' group hover no hidden count');checks++;
  // narrow layouts should not unconditionally show a compact numeric label in NONE/TITLE
  ids.get('kwc-root').getBoundingClientRect=()=>({width:225});
  context.renderPinnedBar();
  assert.strictEqual(ids.get('kwc-pinned-label').textContent.includes('6'),msg,mode+' compact mode count visibility');checks++;
}
for(const rel of [
  'kwc-platform-bukkit/src/main/java/dev/kokoto/webchat/BukkitConfigValuesLoader.java',
  'kwc-platform-fabric/src/common/java/dev/kokoto/webchat/fabric/FabricConfigValuesLoader.java',
  'kwc-platform-forge/src/common/java/dev/kokoto/webchat/forge/ForgeConfigValuesLoader.java',
  'kwc-platform-neoforge/src/common/java/dev/kokoto/webchat/neoforge/NeoForgeConfigValuesLoader.java',
]) {
  const s=fs.readFileSync(path.join(root,rel),'utf8');
  assert(s.includes('c.getString("pinned.count-display", "MESSAGE")'),rel+' default'); checks++;
}
const server=fs.readFileSync(path.join(root,'kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java'),'utf8');
assert(server.includes('m.put("pinnedCountDisplay"'));checks++;
console.log(`KWC_534_PIN_COUNT_DISPLAY_PASS assertions=${checks}`);
