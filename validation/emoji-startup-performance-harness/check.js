#!/usr/bin/env node
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const emoji = read('frontend/inner/70-emoji-upload-compose.js');
const startup = read('frontend/inner/150-startup.js');
const apiSource = read('frontend/inner/10-text-media-api.js');
const server = read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
let checks = 0;
function ok(test, label) { assert.ok(test,label); checks++; }
function equal(actual, expected, label) { assert.deepStrictEqual(actual, expected,label); checks++; }
function extract(start, end) {
  const i=emoji.indexOf(start); const j=emoji.indexOf(end, i+start.length);
  assert.ok(i>=0 && j>i,'test extraction markers');
  return emoji.slice(i,j);
}
const startupIdx=startup.indexOf('restoreCachedEmojiCatalog()');
ok(startupIdx>=0,'restore cached catalog');
ok(!startup.includes('await loadEmojis();'),'no blocking emoji await');
ok(startup.indexOf('loadEmojis({retryOnFailure') > startupIdx,'async emoji catalog update');
ok(server.includes('If-None-Match') && server.includes('sendResponseHeaders(304, -1)'),'conditional server response');
ok(server.includes('Access-Control-Expose-Headers') && server.includes('"ETag"'),'ETag exposed for cross origin clients');
ok(apiSource.includes('r.status === 304 && opts.allowNotModified === true'),'304 JSON parse bypass');
ok(apiSource.includes('delete fetchOpts.allowNotModified'),'client-only flags not passed to fetch');
ok(emoji.includes('state.emojiLoadPromise'),'in-flight load dedupe');
ok(emoji.includes('state.emojiPendingForcePromise'),'admin/catalog invalidation not lost');

const core=extract('  async function loadEmojis(options = {}) {','  function canUpload()');
function makeCore(getResponse) {
 const calls=[];
 const state={config:{emojiEnabled:true},emojiCatalogLoaded:true,emojiCatalogEtag:'"a"',emojiEnabled:true,emojiItems:[{id:'old'}],emojiPacks:[],emojiMessageTokenLimit:0,emojiTokenFormat:'short'};
 const noop=()=>{};
 const ctx={state,console,Map,Date,Math,Number,String,Array,Object,Promise,
  api:async (path,opts)=>{calls.push({path,opts});return getResponse(calls.length)},
  clearEmojiRetryTimer:noop,scheduleEmojiRetry:noop,updateEmojiButton:noop,
  updateDirectMessageComposeControls:noop,updateGroupChatComposeControls:noop,
  renderEmojiPanel:noop,applyPresentationPreferences:noop,rebuildCustomEmojiLookups:noop,
  refreshCustomEmojiRenderedSurfaces:noop,scheduleEmojiCatalogCacheStore:noop,storeEmojiCatalogCache:noop,
  apiResourceUrl:v=>v,normalizeEmojiTokenFormat:v=>v};
 vm.createContext(ctx);
 vm.runInContext(core+'\nthis.loadEmojis=loadEmojis;',ctx);
 return {ctx,calls,state};
}
(async()=>{
 let s=makeCore(()=>({notModified:true,etag:'"a"'}));
 equal(await s.ctx.loadEmojis(),true,'304 returns success');
 equal(s.state.emojiItems.length,1,'304 does not wipe cache');
 equal(s.state.emojiItems[0].id,'old','304 keeps original ids');
 equal(s.calls.length,1,'304 one network call');
 equal(s.calls[0].opts.headers['If-None-Match'],'"a"','conditional header sent');
 equal(s.calls[0].opts.timeoutMs,20000,'catalog fetch bounded timeout');
 s=makeCore(()=>({ok:true,enabled:true,packs:[{id:'new'}],items:[{id:'new',url:'/emojis/new'}],_kwcCatalogEtag:'"b"',messageTokenLimit:0}));
 await s.ctx.loadEmojis();
 equal(s.state.emojiItems[0].id,'new','new catalog replaces cached');
 equal(s.state.emojiCatalogEtag,'"b"','new etag stored');
 equal(s.state.emojiMessageTokenLimit,0,'zero token limit stays unlimited');
 let resolveFirst;
 s=makeCore(i=>i===1 ? new Promise(r=>{resolveFirst=r}) : {enabled:true,items:[{id:'after'}],_kwcCatalogEtag:'"z"'});
 const first=s.ctx.loadEmojis();
 const forced=s.ctx.loadEmojis({force:true});
 equal(s.calls.length,1,'coalesced inflight request');
 resolveFirst({enabled:true,items:[{id:'before'}],_kwcCatalogEtag:'"x"'});
 await Promise.all([first,forced]);
 equal(s.calls.length,2,'force refresh performed after previous fetch');
 equal(s.state.emojiItems[0].id,'after','force refresh is authoritative');

 const virtual=extract('  function emojiPanelGridHtml(shown, selectedPack, searchOpen, query) {','  function setRenderedEmojiPanelHeight(kind, panel) {');
 const ctx={Array,String,Math,Number,parseFloat,console,
   t:(key, fallback)=>fallback,esc:x=>String(x),emojiButtonHtml:item=>`<button data-emoji-id="${item.id}"></button>`,
   requestAnimationFrame:f=>{f();return 1},cancelAnimationFrame:()=>{},
   installEmojiItemHandlers:()=>{},emojiPickerSizePx:()=>44,
   getComputedStyle:()=>({gridTemplateColumns:'70px 70px 70px 70px',rowGap:'7px'}),
   ResizeObserver:undefined};
 vm.createContext(ctx);vm.runInContext(virtual+'\nthis.emojiPanelGridHtml=emojiPanelGridHtml;this.updateEmojiVirtualGrid=updateEmojiVirtualGrid;',ctx);
 const items=Array.from({length:10000},(_,i)=>({id:String(i)}));
 const html=ctx.emojiPanelGridHtml(items,'',false,'');
 equal((html.match(/data-emoji-id=/g)||[]).length,96,'10k catalog initial DOM bounded to 96 buttons');
 ok(html.includes('kwc-emoji-virtual-canvas'),'stable scroll-height canvas rendered');
 for (const count of [100, 150, 180, 181, 200, 1000, 5000, 10000]) {
   const result=ctx.emojiPanelGridHtml(items.slice(0,count),'',false,'');
   const rendered=(result.match(/data-emoji-id=/g)||[]).length;
   equal(rendered, count<=180?count:96, `windowed item count for ${count} emojis`);
 }
 const short=ctx.emojiPanelGridHtml(items.slice(0,40),'',false,'');
 equal((short.match(/data-emoji-id=/g)||[]).length,40,'small catalogs unchanged');
 const grid={innerHTML:'',style:{setProperty(k,v){this[k]=v;}},querySelector:()=>({getBoundingClientRect:()=>({height:76})})};
 const canvas={style:{}};
 const scroll={isConnected:true,clientWidth:310,clientHeight:300,scrollTop:0,
  _kwcEmojiVirtual:{items,panel:{},startRow:-1,endRow:-1,columns:0,step:0},
  querySelector:s=>s==='.kwc-emoji-virtual-grid'?grid:canvas};
 ctx.updateEmojiVirtualGrid(scroll,true);
 ok((grid.innerHTML.match(/data-emoji-id=/g)||[]).length<=100,'visible window stays small');
 equal(scroll._kwcEmojiVirtual.columns,4,'real grid column count used');
 scroll.scrollTop=83000;
 ctx.updateEmojiVirtualGrid(scroll);
 ok(Number.parseInt(grid.style.transform.match(/\d+/)[0],10)>70000,'visible window moves inside stable canvas');
 ok((grid.innerHTML.match(/data-emoji-id=/g)||[]).length<=100,'scrolling keeps DOM bounded');
 equal(Number.parseInt(canvas.style.height,10),2500*83-7,'canvas keeps full catalog height');
 equal(scroll.scrollTop,83000,'rendering must not change the user scroll offset');
 scroll.scrollTop=1e9;ctx.updateEmojiVirtualGrid(scroll);
 ok(grid.innerHTML.includes('data-emoji-id="9999"'),'elastic overscroll clamps render window to last row');
 scroll.scrollTop=-100;ctx.updateEmojiVirtualGrid(scroll);
 ok(grid.innerHTML.includes('data-emoji-id="0"'),'negative elastic overscroll retains first row');
 equal(canvas.style.height,'207493px','window changes never change full scroll height');
 console.log(`KWC_540_EMOJI_PERFORMANCE_PASS checks=${checks}`);
})().catch(err=>{console.error(err);process.exitCode=1});
