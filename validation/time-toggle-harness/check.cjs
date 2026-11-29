const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'../../frontend/inner/30-reply-identity-frame.js'),'utf8');
const code=source.slice(source.indexOf('  function formatMessageTime(value)'),source.indexOf('  async function setUserLanguage'));
const handlers={},saved={},state={timeDisplayMode:'short'};
const nodes=[];
const root={contains:n=>n.owner==='public'};
function node(owner){
 const n={owner,dataset:{time:'1700000000000'},textContent:'',title:'',setAttribute(k,v){this[k]=v;},
   closest(selector){return selector==='.kwc-time[data-time]'?this:owner==='outside'||owner==='public'?null:{owner};}};
 nodes.push(n);return n;
}
const context={state,localStorage:{setItem:(k,v)=>saved[k]=v},Date,Number,
 formatMessageTimeShort:n=>'TIME:'+n,formatMessageTimeFull:n=>'DATE+TIME:'+n,
 document:{getElementById:()=>root,querySelectorAll:()=>nodes,
 // Preserve the old first-modal trap: group/other DM nodes are not contained here.
 querySelector:()=>({contains:n=>n.owner==='dm-first'}),
 addEventListener:(type,fn)=>{(handlers[type]??=[]).push(fn);}}};
vm.createContext(context);vm.runInContext(code,context);
context.installTimeDisplayDelegation();context.installTimeDisplayDelegation();
assert.equal(handlers.click.length,1);assert.equal(handlers.keydown.length,1);
let checks=2;
function fire(type,target,key){let stopped=false,prevented=false;handlers[type][0]({target,key,preventDefault(){prevented=true;},stopPropagation(){stopped=true;}});return {stopped,prevented};}
for(const owner of ['public','dm-first','dm-second','group','detached-dm','detached-group','inactive-snapshot','pinned']){
 const n=node(owner);state.timeDisplayMode='short';
 const nested={closest:selector=>n.closest(selector)};
 const result=fire('click',nested);
 assert.equal(state.timeDisplayMode,'full',owner+' click switches to full');
 assert.equal(n.textContent,'DATE+TIME:1700000000000');assert.equal(n.title,'TIME:1700000000000');
 assert.equal(saved['kwc.timeDisplayMode'],'full');assert(result.stopped&&result.prevented);checks+=5;
 fire('click',n);assert.equal(state.timeDisplayMode,'short');assert.equal(n.textContent,'TIME:1700000000000');checks+=2;
 fire('keydown',n,'Enter');assert.equal(state.timeDisplayMode,'full');
 fire('keydown',n,' ');assert.equal(state.timeDisplayMode,'short');checks+=2;
}
const outside=node('outside');fire('click',outside);assert.equal(state.timeDisplayMode,'short');checks++;
fire('keydown',nodes[0],'Escape');assert.equal(state.timeDisplayMode,'short');checks++;
// Later rendered rows inherit the current global choice, and all mounted rows update.
state.timeDisplayMode='full';const fresh=node('group');context.installTimeToggle({querySelectorAll:()=>[fresh]});
assert.equal(fresh.textContent,'DATE+TIME:1700000000000');checks++;
context.toggleTimeDisplayMode();assert(nodes.every(n=>n.dataset.timeMode==='short'));checks++;
console.log('TIME_TOGGLE_PASS checks='+checks+' surfaces=public,dm,group,detached,snapshot,pinned');
