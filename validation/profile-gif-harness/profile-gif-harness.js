#!/usr/bin/env node
'use strict';
const fs=require('fs'), path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
let n=0; const check=(c,m)=>{n++; if(!c){console.error('KWC_533_PROFILE_GIF_FAIL: '+m); process.exit(1);}};
const server=read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
const prefs=read('kwc-core/src/main/java/dev/kokoto/webchat/UserPreferenceStore.java');
const inner=read('frontend/inner/110-auth-dm-core.js');
const changelog=read('CHANGELOG.md');
check(inner.includes('accept="image/png,image/jpeg,image/webp,image/gif"'), 'profile picker accepts GIF');
check(server.includes('Set.of("png", "jpg", "webp", "gif").contains(ext)'), 'server profile avatar allowlist accepts GIF');
check(prefs.includes('Set.of("png", "jpg", "jpeg", "webp", "gif")'), 'profile avatar store accepts GIF');
check(server.includes('case "gif": return "image/gif";'), 'profile GIF is served with image/gif');
check(server.includes('ImageMetadataStripper.stripForUpload(file.data, ext)'), 'profile upload still uses metadata pipeline');
check(changelog.includes('Animated GIF profile images'), '5.3.3 changelog documents GIF profile support');
console.log('KWC_533_PROFILE_GIF_PASS assertions='+n);
