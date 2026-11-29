#!/usr/bin/env node
'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
let n=0; const ok=(v,m)=>{n++; if(!v) throw new Error('FAIL: '+m);};
const prefs=read('kwc-core/src/main/java/dev/kokoto/webchat/UserPreferenceStore.java');
const server=read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
const front=read('frontend/inner/110-auth-dm-core.js');
const css=read('kwc-adapter-bluemap/src/main/resources/web/chat.css');
function functionSource(name){
  const marker=`  function ${name}(`, start=front.indexOf(marker);
  if(start<0) throw new Error('missing '+name);
  const next=front.indexOf('\n  function ',start+marker.length);
  return front.slice(start,next<0?front.length:next);
}
const sandbox={state:{}, result:null}; vm.createContext(sandbox);
vm.runInContext(functionSource('normalizedPersonalBlockId'),sandbox);
const uuid='12345678-1234-1234-1234-123456789abc';
ok(vm.runInContext(`normalizedPersonalBlockId('remote~main~${uuid}')`,sandbox)===uuid,'frontend main remote collapses');
ok(vm.runInContext(`normalizedPersonalBlockId('remote~sub~${uuid}')`,sandbox)===uuid,'frontend second remote collapses');
ok(vm.runInContext(`normalizedPersonalBlockId('${uuid}')`,sandbox)===uuid,'frontend local uuid stable');
ok(prefs.includes('RemotePlayerRef remote = RemotePlayerRef.parse(cleaned);'),'server preference parses legacy remote key');
ok(prefs.includes('return RemotePlayerRef.normalizePlayerUuid(remote.playerUuid);'),'server preference collapses legacy remote key to uuid');
ok(prefs.includes('String canonical = String.join(",", out);'),'blocked list canonical serialization exists');
ok(prefs.includes('p.setProperty("privacy.blockedUsers", canonical);'),'legacy block list is migrated on read');
ok(server.includes('if (existing != null) return existing.playerUuid;'),'game/web public sender block identity collapses remote key');
ok(server.includes('storage.listKnownPlayers(uuid, 32)'),'blocked list can resolve a remote identity label after uuid collapse');
ok(server.includes('RemotePlayerRef.baseDisplayName('),'blocked list removes relay server decoration');
ok(css.includes('max-height: min(44vh, 360px)'),'blocked list has bounded height');
ok(css.includes('overflow-y: auto'),'blocked list scrolls internally');
for(const p of [
 'kwc-adapter-dynmap/src/main/resources/dynmap/chat.css','kwc-adapter-liveatlas/src/main/resources/liveatlas/chat.css',
 'kwc-adapter-overviewer/src/main/resources/overviewer/chat.css','kwc-adapter-pl3xmap/src/main/resources/pl3xmap/chat.css',
 'kwc-adapter-squaremap/src/main/resources/squaremap/chat.css','kwc-adapter-unmined/src/main/resources/unmined/chat.css',
 'kwc-standalone-frontend/src/main/resources/standalone/chat.css']){
  const x=read(p); ok(x.includes('max-height: min(44vh, 360px)')&&x.includes('overflow-y: auto'),p+' bounded blocked list');
}
console.log('KWC_533_UUID_BLOCK_LIST_PASS assertions='+n);
