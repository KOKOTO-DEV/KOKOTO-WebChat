const fs=require('fs'), path=require('path');
const root=path.resolve(__dirname,'../..'); let assertions=0;
const read=rel=>fs.readFileSync(path.join(root,rel),'utf8');
function check(v,m){assertions++;if(!v)throw new Error('FAIL: '+m)}
function has(t,n,m){check(t.includes(n),m)}
function lacks(t,n,m){check(!t.includes(n),m)}
const frame=read('frontend/inner/30-reply-identity-frame.js');
const rootAuth=read('frontend/inner/40-root-auth.js');
const upload=read('frontend/inner/70-emoji-upload-compose.js');
const admin=read('frontend/inner/80-pins-admin.js');
const games=read('frontend/inner/85-chat-games.js');
const dm=read('frontend/inner/110-auth-dm-core.js');
const group=read('frontend/inner/130-group-rooms-archive.js');
const state=read('frontend/inner/00-bootstrap-state.js');
const manager=read('kwc-core/src/main/java/dev/kokoto/webchat/ChatGameManager.java');
const commands=read('kwc-core/src/main/java/dev/kokoto/webchat/GameCommandService.java');
const server=read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
const pom=read('pom.xml');
const plugin=read('kwc-platform-bukkit/src/main/resources/plugin.yml');

has(pom,'<version>5.3.2</version>','product Maven version is 5.3.2');
has(plugin,'version: 5.3.2','Bukkit version is 5.3.2');
has(frame,'resizable: !state.minimized && uiResizeEnabled()','adapter resize hit targets are disabled while minimized');
has(frame,'state.minimized || root.dataset.kwcMaximized === "1"','standalone resize zones consider minimized hidden');
has(frame,'handle.style.pointerEvents = hidden ? "none" : "auto"','hidden standalone resize zones cannot intercept clicks');
has(rootAuth,'if (root.__kwcStandaloneResizeUpdate) root.__kwcStandaloneResizeUpdate();','minimize transition synchronously refreshes standalone resize zones');
has(upload,'try {\n      await uploadFiles(files, "file");\n    } finally {\n      input.value = "";','ordinary file picker keeps FileList alive through upload batch');
has(admin,'const snapshotAdminEmojiSelection = async selected =>','Android admin emoji snapshot helper exists');
has(admin,'Promise.allSettled(source.map(async (file, index) =>','Android emoji files are read concurrently before sequential upload');
has(admin,'const bytes = await file.arrayBuffer();','Android emoji snapshot reads file bytes immediately');
has(admin,'new File([bytes], name, {type, lastModified})','Android emoji snapshot detaches from picker-backed handle');
has(admin,'upload.fileReadFailed','Android picker read failures are reported per file with localized feedback');
has(admin,'const selectedTotal = snap.selectedTotal;','emoji batch result retains original selected count');
has(games,'id="kwc-game-poll-multi"','Poll create UI exposes multi-select');
has(games,'id="kwc-game-poll-max"','Poll create UI exposes optional per-voter maximum');
has(games,'pollMultiSelect:selectedType === "poll"','Poll create request sends multi-select policy');
has(games,'const selectedPollOptions = new Set','Poll UI treats voter choices as a de-duplicated set');
has(manager,'LinkedHashMap<String,LinkedHashSet<Integer>> pollVotes','Poll backend stores a de-duplicated selection set per voter');
has(manager,'"already_voted"','Poll backend explicitly handles duplicate choice attempts');
has(manager,'"poll_selection_limit"','Poll backend enforces configured multi-select limit');
has(manager,'pollVotesV2','Poll multi-select choices are persisted');
has(manager,'decodeIntMap(p.getProperty("pollVotes", ""), legacyVotes)','5.3.1 single-choice Poll persistence remains readable');
has(server,'pollMultiSelect','Web create path carries Poll multi-select policy');
has(commands,'single|multi[:max]','Minecraft command usage exposes Poll single/multi modes');
has(games,'game.recruitmentRolesPlaceholder','Recruitment role examples are localized guidance, not fixed labels');
for(const lang of ['en-US','ko-KR','ja-JP','zh-CN']){
  const y=read(`kwc-platform-bukkit/src/main/resources/lang/${lang}.yml`);
  has(y,'recruitmentRolesHelp:',`${lang} explains customizable recruitment roles`);
  has(y,'recruitmentRolesPlaceholder:',`${lang} has editable role-name examples`);
  has(y,'fileReadFailed:',`${lang} has Android file-read failure text`);
}
lacks(dm,'function cleanupPreviewHtml','misleading cleanup preview renderer removed');
lacks(state,'dmCleanupPreview:','DM cleanup preview state removed');
lacks(state,'groupCleanupPreview:','Group cleanup preview state removed');
lacks(group,'state.groupCleanupPreview =','Group cleanup preview response ignored');
console.log(`KWC_532_REGRESSION_PASS assertions=${assertions}`);
