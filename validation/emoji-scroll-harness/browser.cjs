// Optional real-Chromium mobile-layout regression; no npm package or network dependency.
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process'),{pathToFileURL}=require('url');
const root=path.resolve(__dirname,'../..');
const chrome=process.env.KWC_CHROME || (process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'/usr/bin/chromium');
if(!fs.existsSync(chrome)){console.log('EMOJI_SCROLL_BROWSER_SKIP set KWC_CHROME to a Chromium executable');process.exit(0);}
const scratch=path.join(root,'.build-cache','emoji-browser-'+Date.now());fs.mkdirSync(scratch,{recursive:true});
const source=fs.readFileSync(path.join(root,'frontend/inner/70-emoji-upload-compose.js'),'utf8');
const functions=source.slice(source.indexOf('  function emojiPanelGridHtml('),source.indexOf('  function setRenderedEmojiPanelHeight('));
const css=fs.readFileSync(path.join(root,'kwc-standalone-frontend/src/main/resources/standalone/chat.css'),'utf8');
const fixture=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}
html,body{margin:0;width:390px;height:844px;background:#181820}
#fixture{position:absolute;left:10px;top:20px;width:350px;height:350px}
.test-panel{position:relative!important;inset:auto!important;width:320px!important;height:300px!important;display:flex!important;flex-direction:column!important;max-height:none!important;min-height:0!important;box-sizing:border-box}
.test-panel .kwc-emoji-scroll{width:100%!important;height:280px!important;max-height:280px!important;flex:0 0 280px!important;overflow:auto!important}
#kwc-root{position:relative!important;inset:auto!important;width:350px!important;height:350px!important}
</style><div id="fixture"></div><script>
const t=(key,fallback)=>fallback,esc=String,emojiPickerSizePx=()=>44,installEmojiItemHandlers=()=>{};
const emojiButtonHtml=item=>'<div class="kwc-emoji-item-wrap"><button class="kwc-emoji-item" data-emoji-id="'+item.id+'"><span style="display:block;width:44px;height:44px;background:#456"></span><span>'+item.id+'</span></button></div>';
${functions}
const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
window.setup=async(count,kind)=>{
 const host=document.getElementById('fixture');host.innerHTML='';
 const owner=document.createElement('div');owner.id=kind==='public'?'kwc-root':'';
 if(kind!=='public')owner.className='kwc-dm-modal-backdrop'+(kind==='group'?' kwc-group-modal-backdrop':'');
 const panel=document.createElement('div');panel.className='kwc-emoji-panel test-panel'+(kind==='public'?'':' kwc-dm-emoji-panel');
 const items=Array.from({length:count},(_,i)=>({id:String(i)}));panel.innerHTML='<div class="kwc-emoji-scroll">'+emojiPanelGridHtml(items,'pack',false,'')+'</div>';
 owner.append(panel);host.append(owner);installEmojiVirtualGrid(panel,items);await frame();await frame();window.testScroll=panel.querySelector('.kwc-emoji-scroll');
 return {height:testScroll.scrollHeight,client:testScroll.clientHeight,rect:JSON.parse(JSON.stringify(testScroll.getBoundingClientRect()))};
};
window.runCase=async(count,kind)=>{
 const initial=await setup(count,kind);const deviations=[];let maxError=0;
 const maxTop=testScroll.scrollHeight-testScroll.clientHeight;
 for(const desired of [0,20,50,90,130,180,250,350,500,Math.max(0,maxTop-60),maxTop,Math.max(0,maxTop-100),90,0]){
  const expected=Math.max(0,Math.min(maxTop,desired));testScroll.scrollTop=expected;await frame();await frame();
  const error=Math.abs(testScroll.scrollTop-expected);maxError=Math.max(maxError,error);
  if(error>2||Math.abs(testScroll.scrollHeight-initial.height)>2)deviations.push({expected,actual:testScroll.scrollTop,height:testScroll.scrollHeight});
 }
 return {count,kind,initial:initial.height,maxError,deviations};
};
</script>`;
const page=path.join(scratch,'fixture.html');fs.writeFileSync(page,fixture);
const child=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--disable-extensions','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--remote-debugging-port=0','--user-data-dir='+path.join(scratch,'profile'),'--window-size=390,844','about:blank'],{stdio:'ignore',windowsHide:true});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let socket;let counter=0;const pending=new Map();
async function command(method,params={}){const id=++counter;return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method));},30000);pending.set(id,{resolve,reject,timeout});socket.send(JSON.stringify({id,method,params}));});}
(async()=>{
 const portFile=path.join(scratch,'profile','DevToolsActivePort');
 for(let i=0;i<150&&!fs.existsSync(portFile);i++)await delay(100);
 if(!fs.existsSync(portFile))throw Error('Chrome did not start');
 const port=Number(fs.readFileSync(portFile,'utf8').split('\n')[0]);
 const target=await (await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j;});
 socket.onmessage=event=>{const msg=JSON.parse(event.data),item=pending.get(msg.id);if(!item)return;pending.delete(msg.id);clearTimeout(item.timeout);if(msg.error)item.reject(Error(JSON.stringify(msg.error)));else item.resolve(msg.result);};
 socket.onclose=()=>{for(const item of pending.values()){clearTimeout(item.timeout);item.reject(Error('CDP closed'));}pending.clear();};
 await command('Page.enable');await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await command('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await command('Page.navigate',{url:pathToFileURL(page).href});
 await command('Page.bringToFront');
 for(let i=0;i<100;i++){const r=await command('Runtime.evaluate',{expression:'typeof window.runCase',returnByValue:true});if(r.result.value==='function')break;await delay(50);}
 const results=[];
 for(const kind of ['public','dm','group'])for(const count of [150,180,181,200,256,1000,10000]){
  const response=await command('Runtime.evaluate',{expression:'runCase('+count+','+JSON.stringify(kind)+')',awaitPromise:true,returnByValue:true});
  if(response.exceptionDetails)throw Error(JSON.stringify(response.exceptionDetails));
  results.push(response.result.value);console.log(JSON.stringify(response.result.value));
 }
 const failed=results.filter(r=>r.deviations.length);
 console.log('EMOJI_SCROLL_BROWSER_'+(failed.length?'FAIL':'PASS')+' cases='+results.length+' failed='+failed.length);
 const touchResults=[];
 for(const kind of ['public'])for(const count of [150,200,1000]){
  const setup=await command('Runtime.evaluate',{expression:'setup('+count+','+JSON.stringify(kind)+')',awaitPromise:true,returnByValue:true});
  const rect=setup.result.value.rect;const positions=[0];
  for(let i=0;i<3;i++){
   const x=Math.round(rect.left+rect.width/2),y=Math.round(rect.top+rect.height/2)+40;
   await command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   for(let step=1;step<=8;step++){
    await command('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-step*10,id:1}]});await delay(25);
   }
   await command('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(150);
   const value=await command('Runtime.evaluate',{expression:'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(testScroll.scrollTop))))',awaitPromise:true,returnByValue:true});
   positions.push(value.result.value);
  }
  const jumps=positions.slice(1).some((value,i)=>value-positions[i]>180||value<positions[i]-2);
  const result={kind,count,positions,pass:positions[3]>20&&!jumps};touchResults.push(result);console.log(JSON.stringify(result));
 }
 console.log('EMOJI_TOUCH_BROWSER_'+(touchResults.every(r=>r.pass)?'PASS':'FAIL')+' cases='+touchResults.length);
 fs.writeFileSync(path.join(scratch,'results.json'),JSON.stringify(results,null,2));
 if(failed.length||touchResults.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{
 if(socket&&socket.readyState===1){try{await command('Browser.close');}catch(_){}socket.close();}
 if(child.exitCode===null)child.kill();
});

