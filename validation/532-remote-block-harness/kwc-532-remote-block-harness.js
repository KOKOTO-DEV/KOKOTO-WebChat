#!/usr/bin/env node
'use strict';
const fs=require('fs'), path=require('path'), vm=require('vm');
const root=path.resolve(__dirname,'../..');
const frontend=fs.readFileSync(path.join(root,'frontend/inner/110-auth-dm-core.js'),'utf8');
const server=fs.readFileSync(path.join(root,'kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java'),'utf8');
let assertions=0;
function check(v,m){assertions++; if(!v) throw new Error('FAIL: '+m);}
function functionSource(name){
  const marker=`  function ${name}(`;
  const start=frontend.indexOf(marker);
  if(start<0) throw new Error('missing function '+name);
  const next=frontend.indexOf('\n  function ', start+marker.length);
  return frontend.slice(start, next<0 ? frontend.length : next);
}
const sandbox={state:{config:{serverRelayServerId:'main'}}, result:null};
vm.createContext(sandbox);
vm.runInContext(functionSource('normalizedPersonalBlockId')+'\n'+functionSource('messagePersonalBlockUuid'),sandbox);
const uuid='12345678-1234-1234-1234-123456789abc';
check(vm.runInContext(`messagePersonalBlockUuid(${JSON.stringify({source:'game',playerUuid:uuid,originServerId:'peer-a',relayHop:0})})`,sandbox)===`remote~peer-a~${uuid}`,'remote public game message uses server-scoped block id');
check(vm.runInContext(`messagePersonalBlockUuid(${JSON.stringify({source:'web',playerUuid:uuid,originServerId:'Peer A',relayHop:0})})`,sandbox)===`remote~peer-a~${uuid}`,'remote server id normalizes exactly like RemotePlayerRef');
check(vm.runInContext(`messagePersonalBlockUuid(${JSON.stringify({source:'game',playerUuid:uuid,originServerId:'main',relayHop:0})})`,sandbox)===uuid,'local public message keeps account uuid');
check(vm.runInContext(`messagePersonalBlockUuid(${JSON.stringify({senderUuid:`remote~peer-b~${uuid}`})})`,sandbox)===`remote~peer-b~${uuid}`,'already canonical remote DM sender remains unchanged');
check(server.includes('private String personalBlockSenderId(ChatMessage msg)'), 'server has canonical public block sender helper');
check(server.includes('RemotePlayerRef.key(originServerId, rawUuid)'), 'server derives remote block key from origin server + uuid');
check(server.includes('userPreferences.isUserBlocked(viewer, blockSenderId)'), 'SSE public broadcast suppresses blocked remote senders');
check(server.includes('userPreferences.isUserBlocked(account, blockSenderId)'), 'public Web Push suppresses blocked remote senders');
check(server.includes('userPreferences.isUserBlocked(targetAccount, blockSenderId)'), 'reply Web Push suppresses blocked remote senders');
console.log(`KWC_532_REMOTE_BLOCK_PASS assertions=${assertions}`);
