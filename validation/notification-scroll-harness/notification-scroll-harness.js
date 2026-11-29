"use strict";
// No browser/network needed: runs the actual notification lifecycle functions
// against a deterministic scroll viewport and fake IntersectionObserver.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");
const source = fs.readFileSync(path.join(__dirname,"../../frontend/inner/90-notifications.js"),"utf8");
const start = source.indexOf("  function readNotificationInbox() {");
const end = source.indexOf("  function addNotificationInboxItem(item) {",start);
assert(start >= 0 && end > start,"notification lifecycle source found");
const code = source.slice(start,end);
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
const seen = [];
class Observer {
  static instances=[];
  constructor(callback,options){this.callback=callback;this.options=options;this.nodes=new Set(); Observer.instances.push(this);}
  observe(node){this.nodes.add(node);}
  unobserve(node){this.nodes.delete(node);}
  disconnect(){this.nodes.clear();}
  emit(node){if(this.nodes.has(node)) this.callback([{target:node,isIntersecting:true}]);}
}
let modalCovered=false;
let attentive=true;
let removeRead=true;
const boxes={};
function makeBox(kind){
  const box = {kind,clientHeight:200,isConnected:true,rect:{top:0,bottom:200,height:200},targets:new Map(), getBoundingClientRect(){return this.rect;},
    querySelector(selector){const id = selector.match(/="([^"]+)"/)?.[1];return id ? this.targets.get(id) || null : null;}};
  boxes[kind]=box;return box;
}
function addMessage(box,id,top){const msg={isConnected:true,id,rect:{top,bottom:top+40,height:40},getBoundingClientRect(){return this.rect;}};box.targets.set(id,msg);return msg;}
const state={token:"token",userUuid:"abc",minimized:false,notificationInboxReadAt:0,notificationInboxItems:[],dmActiveThreadId:"dm-room",groupActiveRoomId:"group-room",dmAuditMode:false,groupAuditMode:false};
const consumed=[];
const context={state, Set,Map,IntersectionObserver:Observer,window:{CSS:{escape:x=>x}},
  document:{getElementById:id=>boxes[{"kwc-messages":"public","kwc-dm-messages":"dm","kwc-group-messages":"group"}[id]] || null,
    querySelector:sel=>sel === '.kwc-modal-backdrop' && modalCovered ? {} : null},
  authenticatedSession:()=>!!state.token,guestChatHidden:()=>false,
  notificationTargetCurrentlyVisible:target=>attentive && (
      target.publicChat===true || target.dmThreadId === state.dmActiveThreadId || target.groupRoomId === state.groupActiveRoomId),
  notificationOption:()=>removeRead,cssEscapeValue:x=>x,
  privateMessageNearBottom:()=>false,privateMessagesHaveAfter:()=>false,
  mutateNotificationInbox:async(action,fields)=>{consumed.push({action,ids:fields.ids});return true;},
  updateNotificationInboxButton:()=>{},refreshOpenNotificationInboxModal:()=>{},
  setTimeout,clearTimeout,Array,Object,String,Number,Math,Date,
};
vm.createContext(context);
vm.runInContext(code,context);
function issue(kind,messageId){const x={id:kind+"-notification",time:Date.now(),type:"test",read:false};if(kind==="public")x.messageId=messageId;else if(kind==="dm"){x.dmThreadId="dm-room";x.dmMessageId=messageId;}else{x.groupRoomId="group-room";x.groupMessageId=messageId;}state.notificationInboxItems=[x];return x;}
function schedule(kind){if(kind==="public")context.scheduleVisiblePublicNotificationRead();else context.scheduleVisiblePrivateNotificationRead(kind);}
async function setup(kind){
  const box=makeBox(kind),msg=addMessage(box,"101",320);
  issue(kind,"101");schedule(kind);await wait(160);
  assert.strictEqual(state.notificationInboxItems.length,1,kind+": off-screen notification remains");
  const watcher=vm.runInContext("notificationTargetViewportObservers", context)?.[kind];
  assert(watcher?.observer?.nodes?.has(msg),kind+": off-screen target watched");
  return {box,msg,watcher};
}
(async()=>{
  let checks=0;
  for(const kind of ["public","dm","group"]){
    const {msg,watcher}=await setup(kind);
    checks++;
    msg.rect.top=80;msg.rect.bottom=120;
    watcher.observer.emit(msg); await wait(165);
    assert.strictEqual(state.notificationInboxItems.length,0,kind+": observing scroll into viewport removes exact alert");
    checks++;
  }
  const {msg,watcher}=await setup("public");
  modalCovered=true;msg.rect.top=70;msg.rect.bottom=110;watcher.observer.emit(msg);await wait(165);
  assert.strictEqual(state.notificationInboxItems.length,1,"covered public chat cannot acknowledge");checks++;
  modalCovered=false;attentive=false;watcher.observer.emit(msg);await wait(165);
  assert.strictEqual(state.notificationInboxItems.length,1,"inactive browser cannot acknowledge");checks++;
  attentive=true;watcher.observer.emit(msg);await wait(165);
  assert.strictEqual(state.notificationInboxItems.length,0,"focused and visible public target acknowledges");checks++;
  const dm=await setup("dm");
  state.dmActiveThreadId="another-room";
  dm.msg.rect.top=70;dm.msg.rect.bottom=110;dm.watcher.observer.emit(dm.msg);await wait(165);
  assert.strictEqual(state.notificationInboxItems.length,1,"different DM must not consume alert");checks++;
  state.dmActiveThreadId="dm-room";schedule("dm");await wait(165);
  assert.strictEqual(state.notificationInboxItems.length,0,"correct DM consumes alert");checks++;
  const group=await setup("group");
  removeRead=false;group.msg.rect.top=70;group.msg.rect.bottom=110;group.watcher.observer.emit(group.msg);await wait(165);
  assert.strictEqual(state.notificationInboxItems.length,1,"read-only mode retains row");
  assert.strictEqual(state.notificationInboxItems[0].read,true,"read-only mode marks row read");checks++;
  removeRead=true;
  // Re-rendered virtual rows must be re-observed and old detached nodes removed.
  const old=await setup("public");
  old.msg.isConnected=false;
  const fresh=addMessage(old.box,"101",300);
  schedule("public");await wait(165);
  assert(!old.watcher.observer.nodes.has(old.msg) && old.watcher.observer.nodes.has(fresh),"replaced virtual row gets observed");checks++;
  fresh.rect.top=75;fresh.rect.bottom=115;old.watcher.observer.emit(fresh);await wait(165);
  assert.strictEqual(state.notificationInboxItems.length,0,"re-rendered row acknowledged");checks++;
  assert(consumed.some(x=>x.action==="delete-items"),"canonical delete mutation invoked");checks++;
  context.disconnectNotificationTargetViewportObservers();
  assert(Object.values(vm.runInContext("notificationTargetViewportObservers", context)).every(x=>!x.observer && x.nodes.size===0),"logout disconnects observers");checks++;
  console.log(`KWC_540_NOTIFICATION_SCROLL_PASS checks=${checks} modes=public,dm,group`);
})().catch(e=>{console.error(e);process.exitCode=1;});
