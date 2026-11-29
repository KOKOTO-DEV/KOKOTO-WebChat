const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let assertions = 0;
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
function check(value, message) { assertions++; if (!value) throw new Error(`FAIL: ${message}`); }
function has(text, needle, message) { check(text.includes(needle), message); }
function notHas(text, needle, message) { check(!text.includes(needle), message); }

const frame = read('frontend/inner/30-reply-identity-frame.js');
const priv = read('frontend/inner/115-private-multiwindow.js');
const css = read('kwc-standalone-frontend/src/main/resources/standalone/chat.css');
const publicHistory = read('frontend/inner/50-public-history-virtual-scroll.js');
const privateUi = read('frontend/inner/120-dm-ui-typing.js');

// Public chat is the physically verified authority for embedded mobile keyboard
// geometry. R10 must preserve a user-resized embedded frame: keyboard focus may
// move/shrink it only enough to remain inside the parent's visible viewport, then
// restore its exact pre-keyboard inline geometry afterward.
has(frame, 'function mobileVisibleViewportRect(targetWindow = window)', 'shared public visible viewport helper exists');
has(frame, 'Math.min(...widths)', 'public helper uses smallest positive width source');
has(frame, 'Math.min(...heights)', 'public helper uses smallest positive height source');
has(frame, 'return mobileVisibleViewportRect(window);', 'Standalone public chat uses local actual-visible viewport helper');
has(frame, 'const visible = mobileVisibleViewportRect(parentWindow);', 'embedded public chat uses parent visible viewport while editing');
has(frame, 'const fitRememberedFrameToVisibleViewport = visible => {', 'embedded keyboard guard has a preserve-size fit helper');
has(frame, 'rect: rect ? {left:Number(rect.left)||0, top:Number(rect.top)||0, width:Math.max(1, Number(rect.width)||1), height:Math.max(1, Number(rect.height)||1)} : null', 'keyboard guard captures the real pre-keyboard frame rectangle');
has(frame, 'Math.min(Number(base.width) || 1, Number(visible.width) || 1)', 'keyboard guard never expands a smaller user-resized frame width');
has(frame, 'Math.min(Number(base.height) || 1, Number(visible.height) || 1)', 'keyboard guard never expands a smaller user-resized frame height');
has(frame, 'const fitted = fitRememberedFrameToVisibleViewport(visible);', 'embedded frame applies fitted preserved-size geometry');
notHas(frame, 'frame.style.setProperty("width", visible.width + "px"', 'embedded focus no longer forces frame width to full visible viewport');
notHas(frame, 'frame.style.setProperty("height", visible.height + "px"', 'embedded focus no longer forces frame height to full visible viewport');
notHas(frame, '(layoutHeight - Number(vv.height || 0)) >= 80', 'legacy 80px public keyboard delta gate is removed');
has(frame, 'restoreFrame();', 'public pre-keyboard frame restoration remains');
has(frame, 'keyboardChatSession = captureKeyboardChatSession(event.target)', 'keyboard focus captures the active public/DM/group chat session');
has(frame, 'anchor.atBottom === true', 'keyboard session records whether the active conversation was at bottom');
has(frame, 'element.id === "kwc-group-input"', 'group composer resolves to group keyboard context');
has(frame, 'element.id === "kwc-dm-input"', 'DM composer resolves to DM keyboard context');
has(frame, 'restoreChatViewAnchorNow(session.type, session.anchor)', 'non-bottom keyboard sessions restore their captured message anchor');
has(frame, 'else box.scrollTop = box.scrollHeight', 'private chat bottom sessions follow the shrinking keyboard viewport');
has(frame, 'const syncPrivateMobileSurfaces = () => {', 'public keyboard guard explicitly resynchronizes private surfaces');
has(frame, 'typeof wrap.__kwcMobileViewportSync === "function"', 'public guard invokes private viewport synchronization hook');
has(frame, 'if (element.matches("textarea, [contenteditable=true]")) return true;', 'mobile keyboard guard accepts generic textarea/contenteditable editors');
has(frame, 'if (!element.matches("input")) return false;', 'mobile keyboard guard evaluates every input editor rather than public-chat IDs only');
has(frame, 'const rebaseKeyboardChatSession = (typeHint = "") => {', 'keyboard session can be rebased after a real user scroll');
has(frame, 'session.atBottom = anchor.atBottom === true;', 'rebasing updates the sticky bottom-follow decision instead of keeping focus-time state forever');
has(frame, 'document.addEventListener("touchmove", markKeyboardUserScrollIntent', 'mobile touch scrolling marks keyboard-session user intent');
has(frame, 'document.addEventListener("scroll", keyboardScrollCapture, true)', 'inertial element scrolling rebases the active keyboard session');
has(frame, 'window.__kwcMobileKeyboardAdoptChatPosition = type => rebaseKeyboardChatSession', 'explicit latest navigation can adopt the current chat position as the new keyboard baseline');
check(/\.kwc-panel\s*\{[\s\S]{0,500}?overflow:\s*hidden;/.test(css), 'public .kwc-panel remains the physical overflow clipping surface');
check(/#kwc-root > \.kwc-panel > \.kwc-dm-modal-backdrop\.kwc-private-panel-mounted\s*\{[\s\S]{0,900}?position:\s*absolute !important;[\s\S]{0,900}?overflow:\s*hidden !important;/.test(css), 'mobile private backdrop CSS is absolutely clipped inside public .kwc-panel');
has(publicHistory, 'window.__kwcMobileKeyboardAdoptChatPosition("public")', 'public latest jump explicitly adopts the new bottom keyboard baseline');
has(publicHistory, 'setTimeout(settleLatestAffordance, 260)', 'public latest button is re-evaluated after settled mobile layout');
has(privateUi, 'window.__kwcMobileKeyboardAdoptChatPosition(chatType)', 'DM/group latest jumps explicitly adopt their new bottom keyboard baseline');
has(privateUi, 'setTimeout(() => settleLatest(chatType, box), 260)', 'DM/group latest buttons are re-evaluated after settled mobile layout');

// DM/group mobile single-pane surfaces must share the exact .kwc-panel clipping
// box that already keeps public chat above the software keyboard. Sharing only
// #kwc-root was insufficient on physical mobile because private overlay overflow
// could still escape the public panel boundary.
has(priv, '&& !mobileKeyboardEnvironment()', 'smartphones/tablets cannot enter desktop private multi-window');
has(priv, 'function mountPrivateListSurface(wrap)', 'mobile private list surface has a shared-panel mount helper');
has(priv, 'wrap.classList.add("kwc-private-panel-mounted")', 'mobile private list surface is marked when mounted inside public panel');
has(priv, 'panel.appendChild(wrap)', 'mobile private DM/group surface mounts inside .kwc-panel instead of document.body');
has(priv, 'if (wrap.classList.contains("kwc-private-panel-mounted"))', 'private viewport-fit recognizes shared-panel mobile geometry');
has(priv, 'wrap.style.setProperty("position", "absolute", "important")', 'shared-panel private backdrop is bounded absolutely by .kwc-panel');
has(priv, 'const embeddedFrameOwnsVisibleGeometry = () => {', 'private viewport code recognizes embedded frame authority');
has(priv, 'wrap.style.setProperty("inset", "0", "important")', 'embedded private backdrop fills the live iframe box');
has(priv, 'wrap.style.setProperty("height", "auto", "important")', 'embedded private backdrop does not pin stale child viewport height');
has(priv, 'const visible = mobileVisibleViewportRect(window);', 'Standalone private chat uses local actual-visible viewport helper');
has(priv, 'wrap.__kwcMobileViewportSync = syncSettled;', 'private viewport exposes settled resync hook to public frame guard');
has(priv, 'requestAnimationFrame(sync)', 'private resync includes next-frame geometry settlement');
has(priv, 'setTimeout(sync, 80)', 'private resync covers early keyboard animation settlement');
has(priv, 'setTimeout(sync, 260)', 'private resync covers late keyboard animation settlement');
has(priv, 'document.addEventListener("focusin", focusSync, true)', 'private viewport resyncs when a mobile editor receives focus');
has(priv, 'parentWindow.visualViewport.addEventListener("resize", syncSettled', 'embedded private viewport observes settled parent viewport changes');
notHas(priv, 'function privateVisibleViewportRect()', 'failed parent/child rectangle intersection helper is not restored');

// Execute the public helper in isolation to preserve its cross-browser cases.
const start = frame.indexOf('  function mobileVisibleViewportRect(targetWindow = window)');
const end = frame.indexOf('\n\n  function standaloneMobileViewportRect()', start);
check(start >= 0 && end > start, 'public helper source can be extracted');
const helperSource = frame.slice(start, end).replace(/^  /gm, '');
const makeHelper = new Function('window', `${helperSource}; return mobileVisibleViewportRect;`);
const fallbackWindow = {innerWidth:999, innerHeight:999, document:{documentElement:{clientWidth:999, clientHeight:999}}};
const helper = makeHelper(fallbackWindow);
let result = helper({
  visualViewport:{width:700, height:420, offsetLeft:3, offsetTop:11},
  innerWidth:700, innerHeight:800,
  document:{documentElement:{clientWidth:700, clientHeight:800}}
});
check(result.height === 420, 'VisualViewport-only public keyboard shrink wins');
check(result.width === 700, 'public visible width remains correct');
check(result.left === 3 && result.top === 11, 'public VisualViewport offsets are retained');
result = helper({
  visualViewport:{width:700, height:800, offsetLeft:0, offsetTop:0},
  innerWidth:700, innerHeight:430,
  document:{documentElement:{clientWidth:700, clientHeight:440}}
});
check(result.height === 430, 'public innerHeight shrink wins when VisualViewport is stale');

// Execute the mobile mount helper: private list surfaces must share the exact
// .kwc-panel box that already works for public chat on physical mobile.
const mountStart = priv.indexOf('  function mountPrivateListSurface(wrap)');
const mountEnd = priv.indexOf('\n\n  // The panel-mounted mobile path is authoritative.', mountStart);
check(mountStart >= 0 && mountEnd > mountStart, 'mobile private mount helper source can be extracted');
const mountSource = priv.slice(mountStart, mountEnd).replace(/^  /gm, '');
let mountedTarget = '';
const fakePanel = { appendChild(){ mountedTarget = 'panel'; } };
const fakeRoot = { querySelector(sel){ return sel === ':scope > .kwc-panel' || sel === '.kwc-panel' ? fakePanel : null; } };
const fakeBody = { appendChild(){ mountedTarget = 'body'; } };
const mountFactory = new Function('document','mobileKeyboardEnvironment','privateMultiWindowSupported', `${mountSource}; return mountPrivateListSurface;`);
const mountMobile = mountFactory({body:fakeBody, getElementById:id => id === 'kwc-root' ? fakeRoot : null}, () => true, () => false);
const mountWrap = {classList:{add(name){ if (name === 'kwc-private-panel-mounted') this.added = true; }}};
check(mountMobile(mountWrap) === fakePanel && mountedTarget === 'panel', 'mobile single-pane private surface mounts into public .kwc-panel');
check(mountWrap.classList.added === true, 'mobile panel-mounted class is applied');
mountedTarget = '';
const mountDesktop = mountFactory({body:fakeBody, getElementById:() => fakeRoot}, () => false, () => false);
check(mountDesktop({classList:{add(){}}}) === fakeBody && mountedTarget === 'body', 'desktop narrow private surface keeps detached body mount');

// Execute installPrivateMobileViewportFit with a deliberately stale child
// VisualViewport. This reproduces the failure that static string checks missed:
// the outer iframe has already been resized by the parent guard, but the child
// still reports the pre-keyboard height. Embedded private chat must fill the
// iframe (height:auto/inset:0), not copy that stale 800px value.
const privateStart = priv.indexOf('  function installPrivateMobileViewportFit(wrap)');
const privateEnd = priv.indexOf('\n\n  function syncPrivateConversationWindowTitle(', privateStart);
check(privateStart >= 0 && privateEnd > privateStart, 'private viewport-fit source can be extracted');
const privateSource = priv.slice(privateStart, privateEnd).replace(/^  /gm, '');

function makeStyle() {
  const values = new Map();
  const priorities = new Map();
  return {
    setProperty(name, value, priority='') { values.set(name, String(value)); priorities.set(name, String(priority || '')); },
    removeProperty(name) { values.delete(name); priorities.delete(name); },
    getPropertyValue(name) { return values.get(name) || ''; },
    getPropertyPriority(name) { return priorities.get(name) || ''; },
    _value(name) { return values.get(name); }
  };
}
function makeClassList() {
  const values = new Set();
  return { add(...names){ names.forEach(n => values.add(n)); }, remove(...names){ names.forEach(n => values.delete(n)); }, contains(name){ return values.has(name); } };
}
function makeSurface() {
  const modalStyle = makeStyle();
  const wrapStyle = makeStyle();
  const attrs = new Map();
  const modalAttrs = new Map();
  const modal = {
    style: modalStyle,
    setAttribute(k,v){ modalAttrs.set(k,String(v)); },
    getAttribute(k){ return modalAttrs.get(k) || null; },
    removeAttribute(k){ modalAttrs.delete(k); }
  };
  const wrap = {
    dataset: {},
    style: wrapStyle,
    classList: makeClassList(),
    querySelector(sel){ return sel === ':scope > .kwc-dm-modal' ? modal : null; },
    setAttribute(k,v){ attrs.set(k,String(v)); },
    getAttribute(k){ return attrs.get(k) || null; },
    removeAttribute(k){ attrs.delete(k); }
  };
  return {wrap, modal, wrapStyle, modalStyle};
}
function eventTarget(extra={}) {
  return Object.assign({ addEventListener(){}, removeEventListener(){} }, extra);
}
function installPrivateForTest({embedded, visible, rootMounted=false}) {
  const parent = eventTarget({visualViewport:eventTarget()});
  const win = eventTarget({visualViewport:eventTarget()});
  win.parent = embedded ? parent : win;
  win.frameElement = embedded ? {} : null;
  const doc = eventTarget({body:{contains(){ return true; }}});
  const state = {isStandalone:!embedded, isPip:false};
  let visibleCalls = 0;
  const mobileVisibleViewportRect = () => { visibleCalls++; return visible; };
  const factory = new Function(
    'state','window','document','privateMultiWindowSupported','mobileVisibleViewportRect',
    'mobileKeyboardEnvironment','mobileKeyboardEditable','installIndependentChatWindow',
    'reflowModalIntoVisibleViewport','setTimeout','requestAnimationFrame',
    `${privateSource}; return installPrivateMobileViewportFit;`
  );
  const install = factory(
    state, win, doc, () => false, mobileVisibleViewportRect,
    () => true, () => true, () => {}, () => {},
    fn => { fn(); return 1; }, fn => { fn(); return 1; }
  );
  const surface = makeSurface();
  if (rootMounted) surface.wrap.classList.add('kwc-private-panel-mounted');
  install(surface.wrap);
  return {...surface, visibleCalls};
}

let surface = installPrivateForTest({embedded:true, rootMounted:true, visible:{left:0, top:0, width:700, height:800}});
check(surface.wrapStyle._value('position') === 'absolute', 'mobile panel-mounted private backdrop uses the public panel coordinate system');
check(surface.wrapStyle._value('height') === 'auto', 'panel-mounted stale child viewport cannot pin private backdrop to pre-keyboard height');
check(surface.wrapStyle._value('width') === 'auto', 'panel-mounted private backdrop follows public panel width rather than stale child pixels');
check(surface.wrapStyle._value('inset') === '0', 'panel-mounted private backdrop is bounded by .kwc-panel');
check(surface.modalStyle._value('height') === '100%', 'panel-mounted DM/group modal fills the bounded public panel');
check(surface.visibleCalls === 0, 'panel-mounted private fit does not consult stale child visible viewport geometry');
check(typeof surface.wrap.__kwcMobileViewportSync === 'function', 'panel-mounted private surface publishes resync hook');

surface = installPrivateForTest({embedded:false, visible:{left:2, top:9, width:700, height:420}});
check(surface.wrapStyle._value('height') === '420px', 'Standalone private backdrop follows local actual-visible height');
check(surface.wrapStyle._value('width') === '700px', 'Standalone private backdrop follows local actual-visible width');
check(surface.wrapStyle._value('left') === '2px' && surface.wrapStyle._value('top') === '9px', 'Standalone private backdrop retains visible viewport offsets');
check(surface.visibleCalls > 0, 'Standalone private fit consults local actual-visible viewport geometry');

// Execute the keyboard guard state machine around the R7 regression:
// focus while at bottom -> explicit latest/bottom state -> manual scroll upward
// while the editor remains focused -> later viewport sync. The manual scroll must
// rebase the keyboard session so the next sync restores the user's anchor instead
// of dragging the conversation back to latest.
const guardStart = frame.indexOf('  function installMobileKeyboardViewportGuard()');
const guardEnd = frame.indexOf('\n\n  function forceStandaloneMobileMaximized(', guardStart);
check(guardStart >= 0 && guardEnd > guardStart, 'mobile keyboard guard source can be extracted');
const guardSource = frame.slice(guardStart, guardEnd).replace(/^  /gm, '');

// Execute the R10 embedded-frame resize case. The frame starts smaller than the
// parent viewport and overlaps the software keyboard. Focus must preserve 300x360,
// move only upward to fit 800x450, and restore the exact original inline styles.
{
  const embeddedListeners = {doc:{}, win:{}, parent:{}};
  const add = (bucket, type, fn) => ((bucket[type] ||= []).push(fn));
  const style = makeStyle();
  style.setProperty('left', '420px');
  style.setProperty('top', '300px');
  style.setProperty('width', '300px');
  style.setProperty('height', '360px');
  const embeddedFrame = {
    style,
    getBoundingClientRect(){ return {left:420, top:300, width:300, height:360}; }
  };
  const embeddedInput = {id:'kwc-input', closest(){ return null; }};
  const embeddedBox = {scrollTop:900, scrollHeight:1000, clientHeight:100, isConnected:true, contains(){ return false; }};
  const embeddedDocument = {
    activeElement:embeddedInput,
    getElementById(id){ return id === 'kwc-messages' ? embeddedBox : null; },
    querySelectorAll(){ return []; },
    addEventListener(type, fn){ add(embeddedListeners.doc, type, fn); }
  };
  const parentViewport = eventTarget({width:800, height:450, offsetLeft:0, offsetTop:0});
  const parentWindow = eventTarget({
    visualViewport:parentViewport,
    innerWidth:800,
    innerHeight:800,
    document:{documentElement:{clientWidth:800, clientHeight:800}},
    addEventListener(type, fn){ add(embeddedListeners.parent, type, fn); }
  });
  const embeddedWindow = {
    __kwcMobileKeyboardViewportGuardInstalled:false,
    visualViewport:null,
    frameElement:embeddedFrame,
    parent:parentWindow,
    addEventListener(type, fn){ add(embeddedListeners.win, type, fn); }
  };
  const embeddedState = {isStandalone:false, isPip:false, groupActiveRoomId:'', dmActiveThreadId:'', autoFollowLatest:true};
  const embeddedFactory = new Function(
    'window','document','state','mobileKeyboardEnvironment','mobileKeyboardEditable',
    'captureChatViewAnchor','restoreChatViewAnchorNow','stickToBottomStable',
    'forceStandaloneMobileMaximized','mobileVisibleViewportRect','setTimeout','requestAnimationFrame',
    `${guardSource}; return installMobileKeyboardViewportGuard;`
  );
  const embeddedInstall = embeddedFactory(
    embeddedWindow, embeddedDocument, embeddedState, () => true, el => el === embeddedInput,
    () => ({messageId:'m1', offset:0, atBottom:true}), () => true, () => {}, () => {},
    target => ({
      left:Number(target.visualViewport && target.visualViewport.offsetLeft)||0,
      top:Number(target.visualViewport && target.visualViewport.offsetTop)||0,
      width:Math.min(Number(target.visualViewport && target.visualViewport.width)||9999, Number(target.innerWidth)||9999, Number(target.document.documentElement.clientWidth)||9999),
      height:Math.min(Number(target.visualViewport && target.visualViewport.height)||9999, Number(target.innerHeight)||9999, Number(target.document.documentElement.clientHeight)||9999)
    }),
    fn => { fn(); return 1; }, fn => { fn(); return 1; }
  );
  embeddedInstall();
  embeddedListeners.doc.focusin[0]({target:embeddedInput});
  check(style._value('width') === '300px', 'embedded keyboard focus preserves smaller user-resized frame width');
  check(style._value('height') === '360px', 'embedded keyboard focus preserves smaller user-resized frame height');
  check(style._value('left') === '420px', 'embedded keyboard focus preserves horizontal position when it already fits');
  check(style._value('top') === '90px', 'embedded keyboard focus moves the resized frame upward only enough to clear keyboard');
  check(style._value('width') !== '800px' && style._value('height') !== '450px', 'embedded keyboard focus does not maximize frame to visible viewport');
  embeddedDocument.activeElement = null;
  embeddedListeners.doc.focusout[0]({target:embeddedInput});
  check(style._value('left') === '420px' && style._value('top') === '300px', 'embedded focusout restores exact pre-keyboard frame position');
  check(style._value('width') === '300px' && style._value('height') === '360px', 'embedded focusout restores exact pre-keyboard resized dimensions');
}

const guardListeners = {doc:{}, win:{}};
const addGuardListener = (bucket, type, fn) => ((bucket[type] ||= []).push(fn));
const guardBox = {
  scrollTop:900, scrollHeight:1000, clientHeight:100, isConnected:true,
  contains(target){ return target === this || !!(target && target.__insideGuardBox); }
};
const guardInput = {id:'kwc-input', closest(){ return null; }};
const guardDocument = {
  activeElement:guardInput,
  getElementById(id){ return id === 'kwc-messages' ? guardBox : null; },
  querySelectorAll(){ return []; },
  addEventListener(type, fn){ addGuardListener(guardListeners.doc, type, fn); }
};
const guardWindow = {
  __kwcMobileKeyboardViewportGuardInstalled:false, visualViewport:null, frameElement:null,
  addEventListener(type, fn){ addGuardListener(guardListeners.win, type, fn); }
};
guardWindow.parent = guardWindow;
let guardBottomWrites = 0;
let guardAnchorRestores = 0;
const guardState = {isStandalone:false, isPip:true, groupActiveRoomId:'', dmActiveThreadId:'', autoFollowLatest:true};
const guardFactory = new Function(
  'window','document','state','mobileKeyboardEnvironment','mobileKeyboardEditable',
  'captureChatViewAnchor','restoreChatViewAnchorNow','stickToBottomStable',
  'forceStandaloneMobileMaximized','mobileVisibleViewportRect','setTimeout','requestAnimationFrame',
  `${guardSource}; return installMobileKeyboardViewportGuard;`
);
const installGuard = guardFactory(
  guardWindow, guardDocument, guardState, () => true, () => true,
  () => ({messageId:'m1', offset:0, atBottom:(guardBox.scrollHeight - guardBox.clientHeight - guardBox.scrollTop) <= 48}),
  () => { guardAnchorRestores++; return true; },
  () => { guardBottomWrites++; guardBox.scrollTop = guardBox.scrollHeight - guardBox.clientHeight; },
  () => {}, () => ({left:0, top:0, width:300, height:400}),
  fn => { fn(); return 1; }, fn => { fn(); return 1; }
);
installGuard();
check(Array.isArray(guardListeners.doc.focusin) && guardListeners.doc.focusin.length === 1, 'keyboard guard installs focus listener');
guardListeners.doc.focusin[0]({target:guardInput});
check(guardBottomWrites > 0, 'focused bottom conversation initially follows keyboard viewport changes');

// Simulate a real touch scroll away from latest while the input remains focused.
guardBox.scrollTop = 300;
const beforeManualSyncBottomWrites = guardBottomWrites;
const beforeManualSyncRestores = guardAnchorRestores;
guardListeners.doc.touchmove[0]({target:{__insideGuardBox:true}});
guardListeners.win.resize[0]({});
check(guardBottomWrites === beforeManualSyncBottomWrites, 'manual scroll rebases keyboard session and prevents later resize from forcing latest');
check(guardAnchorRestores > beforeManualSyncRestores, 'later keyboard/viewport sync restores the manually rebased non-bottom anchor');
check(guardState.autoFollowLatest === false, 'manual public scroll clears stale public auto-follow while keyboard remains focused');

// An explicit latest action may adopt bottom again, but it is not sticky: another
// manual scroll can immediately rebase away from it.
guardBox.scrollTop = guardBox.scrollHeight - guardBox.clientHeight;
check(guardWindow.__kwcMobileKeyboardAdoptChatPosition('public') === true, 'explicit latest action can adopt bottom as the current keyboard baseline');
const beforeAdoptResizeBottomWrites = guardBottomWrites;
guardListeners.win.resize[0]({});
check(guardBottomWrites > beforeAdoptResizeBottomWrites, 'adopted latest baseline follows bottom on a later viewport sync');
guardBox.scrollTop = 260;
guardListeners.doc.touchmove[0]({target:{__insideGuardBox:true}});
const beforeSecondManualResizeBottomWrites = guardBottomWrites;
guardListeners.win.resize[0]({});
check(guardBottomWrites === beforeSecondManualResizeBottomWrites, 'manual scroll after latest adoption cancels sticky bottom-follow again');

console.log(`KWC_532_MOBILE_KEYBOARD_COMMON_PASS assertions=${assertions}`);
