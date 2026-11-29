const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'frontend/inner/70-emoji-upload-compose.js'), 'utf8');
let assertions = 0;
function check(v,m){ assertions++; if(!v) throw new Error('FAIL: '+m); }
function extract(name, nextName){
  const start = src.indexOf(`  function ${name}`) >= 0 ? src.indexOf(`  function ${name}`) : src.indexOf(`  async function ${name}`);
  if(start < 0) throw new Error('missing '+name);
  const endToken = nextName ? [`\n  function ${nextName}`, `\n  async function ${nextName}`].map(x=>src.indexOf(x,start+1)).filter(x=>x>=0).sort((a,b)=>a-b)[0] : -1;
  return src.slice(start, endToken > start ? endToken : src.length);
}
const helper = extract('mobilePickerBackedUploadEnvironment','snapshotPickerFiles') + '\n' + extract('snapshotPickerFiles','uploadProgressScopeId');
let arrayReads = [];
class MockFile {
  constructor(parts, name, opts={}) { this.parts=parts; this.name=name; this.type=opts.type||''; this.lastModified=opts.lastModified||0; this.size=parts.reduce((n,p)=>n+(p.byteLength||p.length||0),0); }
}
const sandbox = {
  navigator:{userAgent:'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/152 Mobile'},
  File:MockFile,
  console:{warn:()=>{}},
  clipboardFileName:(f,i)=>`fallback-${i}.bin`,
  Promise,
};
vm.createContext(sandbox);
vm.runInContext(helper + '\nthis.mobilePickerBackedUploadEnvironment=mobilePickerBackedUploadEnvironment; this.snapshotPickerFiles=snapshotPickerFiles;', sandbox);
check(sandbox.mobilePickerBackedUploadEnvironment() === true, 'Android is detected as picker-backed mobile environment');
const files = [0,1,2].map(i=>({
  name:`f${i}.png`, type:'image/png', lastModified:100+i,
  async arrayBuffer(){ arrayReads.push(i); return Uint8Array.from([i, i+1, i+2]).buffer; }
}));
(async()=>{
  const snaps = await sandbox.snapshotPickerFiles(files, 'test');
  check(arrayReads.length===3, 'all selected files are read before upload stage');
  check(snaps.length===3, 'selected file count is preserved');
  check(snaps.every((f,i)=>f instanceof MockFile && f.name===`f${i}.png`), 'stable File snapshots preserve names/order');
  check(snaps.every(f=>f.size===3), 'snapshot bytes are retained');
  sandbox.navigator.userAgent='Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
  const desktop = await sandbox.snapshotPickerFiles(files, 'desktop');
  check(desktop[0]===files[0] && desktop[2]===files[2], 'desktop keeps native File objects without memory snapshot');
  console.log(`KWC_532_MOBILE_UPLOAD_PASS assertions=${assertions}`);
})().catch(err=>{ console.error(err); process.exit(1); });
