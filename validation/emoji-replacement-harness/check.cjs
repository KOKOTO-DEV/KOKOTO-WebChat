const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const compose=read('frontend/inner/70-emoji-upload-compose.js');
const emoji=read('frontend/inner/20-emoji-reactions.js');
const refresh=compose.slice(compose.indexOf('  function refreshMountedCustomEmojiImages()'),compose.indexOf('  function refreshCustomEmojiRenderedSurfaces()'));
const recovery=emoji.slice(emoji.indexOf('  function installCustomEmojiImageRecovery('),emoji.indexOf('  function customEmojiOnlyElement('));
const images=[],items=new Map(),timers=new Map(),frames=[];let sequence=0,checks=0;
function makeImage(id,src){const attrs={src};const listeners={};const img={dataset:{kwcEmojiId:id},isConnected:true,naturalWidth:1,complete:false,
 getAttribute:k=>attrs[k]??null,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],addEventListener:(k,v)=>listeners[k]=v,listeners};images.push(img);return img;}
const ctx={document:{querySelectorAll:()=>images},customEmojiById:id=>items.get(id),
 setTimeout:fn=>{timers.set(++sequence,fn);return sequence;},clearTimeout:id=>timers.delete(id),
 requestAnimationFrame:fn=>frames.push(fn),customEmojiRetryUrl:(url,n)=>url+'&retry='+n,String,Number};
vm.createContext(ctx);vm.runInContext(refresh+recovery,ctx);
const img=makeImage('default/hanna1','/api/emojis/hanna1.png?v=old');
ctx.installCustomEmojiImageRecovery({querySelectorAll:()=>[img]});timers.clear();
// Queue a failed old-image retry as far as its animation-frame callback.
img.listeners.error();for(const [id,fn] of [...timers]){timers.delete(id);fn();}
assert.equal(frames.length,1);checks++;
items.set('default/hanna1',{url:'/api/emojis/hanna1.png?v=color'});
const snapshot=makeImage('default/hanna1','/api/emojis/hanna1.png?v=old');
const reaction=makeImage('default/hanna1','/api/emojis/hanna1.png?v=old');
ctx.refreshMountedCustomEmojiImages();
assert(images.every(x=>x.getAttribute('src')==='/api/emojis/hanna1.png?v=color'));checks++;
frames.splice(0).forEach(fn=>fn());
assert.equal(img.getAttribute('src'),'/api/emojis/hanna1.png?v=color','old scheduled retry must not restore stale source');checks++;
img.listeners.error();for(const [id,fn] of [...timers]){timers.delete(id);fn();}frames.splice(0).forEach(fn=>fn());
assert(img.getAttribute('src').includes('v=color&retry=1'));checks++;
ctx.refreshMountedCustomEmojiImages();assert(img.getAttribute('src').includes('v=color&retry=1'),'same revision must not interrupt recovery');checks++;
const render=emoji.slice(emoji.indexOf('  function customEmojiImgHtml('),emoji.indexOf('  function customEmojiRetryUrl('));
vm.runInContext(render,Object.assign(ctx,{emojiRenderSizePx:()=>32,customEmojiTooltipText:()=>'',esc:x=>String(x)}));
assert(ctx.customEmojiImgHtml({id:'default/hanna1',url:'/emoji?v=color'}).includes('data-kwc-emoji-id="default/hanna1"'));checks++;
assert(emoji.includes('class="kwc-reaction-emoji" data-kwc-emoji-id='));checks++;
assert(compose.includes('<img data-kwc-emoji-id="${esc(item.id)}"'));checks++;
console.log('EMOJI_REPLACEMENT_FRONTEND_PASS checks='+checks);
