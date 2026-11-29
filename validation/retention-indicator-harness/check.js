'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const src = read('frontend/inner/110-auth-dm-core.js');
const start = src.indexOf('  function kwcRoomRetentionBadge(kind, room) {');
const end = src.indexOf('  function wireKwcRetentionBadges(root) {', start);
if (start < 0 || end < 0) throw new Error('badge helper missing');
let assertions = 0;
function check(ok, msg) { assertions++; if (!ok) throw new Error(msg); }
const state = {directMessageShowRetentionBadge: true, groupChatShowRetentionBadge: true, directMessageRetentionDays: 0, groupChatRetentionDays: 30};
const context = {
 state,
 fmt: (_key, template, params) => template.replace(/\{days\}/g, params.days),
 t: (_key, fallback) => fallback,
 esc: s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),
 kwcFaIcon: name => `<svg data-icon="${name}"></svg>`
};
vm.createContext(context);
vm.runInContext(src.slice(start,end)+'\nthis.retentionBadge=kwcRoomRetentionBadge;',context);
const badge = (kind,entity) => context.retentionBadge(kind,entity);
let d=badge('group',{retentionExempt: true});
check(d.includes('calendar-days'), 'symbol');
check(d.includes('>30</span>'),'30 days');
check(d.includes('kwc-retention-exemption'), 'exempt mark');
check(d.includes('time-based automatic deletion'), 'scope of exemption');
check(d.includes('message-count limits'), 'count caps are not exempt');
check(d.includes('title='), 'hover tooltip');
check(d.includes('data-kwc-retention-hint='), 'mobile tooltip');
check(d.includes('aria-label='), 'screen reader');
let a=badge('group',{retentionExempt:false});
check(!a.includes('kwc-retention-exemption'),'no dash for ordinary room');
state.groupChatShowRetentionBadge=false;
check(badge('group',{retentionExempt:true})==='','group disabled');
state.groupChatShowRetentionBadge=true;
let b=badge('dm',{retentionExempt:false});
check(b.includes('∞'),'unlimited DM');
check(!b.includes('kwc-retention-exemption'),'unlimited not exempt by default');
state.directMessageRetentionDays=7;
check(badge('dm',{retentionExempt:true}).includes('>7</span>'),'DM independent days');
state.directMessageShowRetentionBadge=false;
check(badge('dm',{retentionExempt:true})==='','DM disabled');
check(badge('group',{retentionExempt:true}).includes('>30</span>'),'group still enabled');
for(const path of ['kwc-core/src/main/java/dev/kokoto/webchat/DirectMessageStore.java','kwc-core/src/main/java/dev/kokoto/webchat/GroupChatStore.java']){
 const code=read(path);
 check(code.includes('retention_exempt'),path+' flag source');
 check(code.includes('retentionExempt ='),path+' visible mapping');
}
for(const path of ['frontend/inner/110-auth-dm-core.js','frontend/inner/130-group-rooms-archive.js']){
 const code=read(path);
 check(code.includes('wireKwcRetentionBadges'),path+' hover/touch registration');
 check(code.includes('kwcRoomRetentionBadge('),path+' badge placement');
}
console.log('KWC_540_RETENTION_INDICATOR_PASS assertions='+assertions);
