const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let assertions = 0;
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
function check(value, message) { assertions++; if (!value) throw new Error(`FAIL: ${message}`); }
function has(text, needle, message) { check(text.includes(needle), message); }
function notHas(text, needle, message) { check(!text.includes(needle), message); }

const manager = read('kwc-core/src/main/java/dev/kokoto/webchat/ChatGameManager.java');
const server = read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
const commands = read('kwc-core/src/main/java/dev/kokoto/webchat/GameCommandService.java');
const games = read('frontend/inner/85-chat-games.js');
const uploads = read('frontend/inner/70-emoji-upload-compose.js');
const admin = read('frontend/inner/80-pins-admin.js');
const frame = read('frontend/inner/30-reply-identity-frame.js');
const rootAuth = read('frontend/inner/40-root-auth.js');
const viewState = read('frontend/inner/120-dm-ui-typing.js');
const privateWindows = read('frontend/inner/115-private-multiwindow.js');
const standaloneCss = read('kwc-standalone-frontend/src/main/resources/standalone/chat.css');
const forge1194 = read('kwc-platform-forge/targets/1.19.4/build.gradle');
const forgeValidator = read('validate-forge-build-config.ps1');

for (const [needle, msg] of [
  ['boolean recruitmentAllowMultipleApplications;', 'application multiplicity policy exists'],
  ['allowMultipleApplications ? normalizeRecruitmentConfirmMode(confirmMode) : "single"', 'one-application mode forces one confirmation'],
  ['return createRecruitment(title, rawRoles, createdBy, relayAnnouncements, autoEndOnCapacity, autoEndAt, false, "single")', 'legacy/default recruitment keeps one active application'],
  ['return createRecruitment(title, rawRoles, createdBy, relayAnnouncements, autoEndOnCapacity, autoEndAt, true, confirmMode)', 'CP3 compatibility signature retains multi-application semantics'],
  ['int capacity = split > 0 ? integer(item.substring(split + 1), -1) : 1;', 'role without capacity defaults to one'],
  ['normalizeRecruitmentConfirmMode', 'confirmation policy normalization exists'],
  ['participantUuids', 'application key keeps canonical user UUID'],
  ['recruitmentApplicationKey', 'role-qualified application key exists'],
  ['recruitmentApplicationKeys', 'per-user application lookup exists'],
  ['if (!game.recruitmentAllowMultipleApplications)', 'single-application replacement branch exists'],
  ['for (String oldKey : new ArrayList<>(recruitmentApplicationKeys(game, uuid)))', 'single-application mode enumerates previous roles before replacement'],
  ['game.participants.remove(oldKey)', 'single-application mode removes previous role before replacement'],
  ['game.participants.containsKey(applicationKey)', 'same-role duplicate detection exists'],
  ['"multi".equals(game.recruitmentConfirmMode)', 'multi-confirm branch exists'],
  ['withdrawRecruitment(String gameId, String uuid, String requestedRole)', 'role-specific withdrawal API exists'],
  ['out.put("recruitmentAllowMultipleApplications", game.recruitmentAllowMultipleApplications)', 'snapshot exposes application policy'],
  ['out.put("recruitmentConfirmMode", game.recruitmentConfirmMode)', 'snapshot exposes confirmation policy'],
  ['p.setProperty("recruitmentAllowMultipleApplications"', 'application policy persists'],
  ['p.setProperty("recruitmentConfirmMode"', 'confirmation policy persists'],
  ['p.containsKey("recruitmentAllowMultipleApplications")', 'new persisted policy is detected during load'],
  ['p.containsKey("recruitmentConfirmMode")', 'CP3 save format is detected for compatibility'],
  ['5.3.1 stored one recruitment application directly under the user UUID', 'legacy 5.3.1 migration path remains'],
]) has(manager, needle, msg);

for (const [needle, msg] of [
  ['body.getOrDefault("recruitmentAllowMultipleApplications", "false")', 'web create reads application policy'],
  ['body.get("recruitmentConfirmMode")', 'web create reads confirmation policy'],
  ['boolean allowMultipleApplications, String confirmMode', 'server create overload carries both recruitment policies'],
  ['autoEndAt, allowMultipleApplications, confirmMode)', 'server passes both policies to manager'],
  ['withdrawRecruitmentChatGame(gameId, ctx.account.uuid, stripControl(body.get("role")', 'web role-specific withdrawal exists'],
  ['"apply".equals(action) || "withdraw".equals(action)', 'relay forwards role for apply and withdraw'],
  ['withdrawRecruitmentChatGame(gameId, remoteViewer, stripControl(body.get("role")', 'relayed role-specific withdrawal exists'],
]) has(server, needle, msg);

for (const [needle, msg] of [
  ['/kchat game create recruitment', 'recruitment create usage remains exposed'],
  ['[single-app|multi-app] [single|multi]', 'command creation exposes application and confirmation policies separately'],
  ['mode.equals("single-app") || mode.equals("one-app") || mode.equals("no-duplicate")', 'command supports one-application policy aliases'],
  ['mode.equals("multi-app") || mode.equals("multi-apply") || mode.equals("allow-duplicate")', 'command supports multi-application policy aliases'],
  ['mode.equals("multi") || mode.equals("multi-confirm")', 'command supports multiple-confirm policy'],
  ['withdraw [eventId] [role]', 'command usage exposes role-specific withdrawal'],
  ['withdrawRecruitmentChatGame(gameId, sender.uuid().toString(), role)', 'command withdraw passes role'],
]) has(commands, needle, msg);

for (const [needle, msg] of [
  ['id="kwc-game-recruitment-duplicate-field"', 'web create has application policy field'],
  ['id="kwc-game-recruitment-block-multiple" checked', 'web defaults to disallowing multiple role applications'],
  ['id="kwc-game-recruitment-confirm-field"', 'web create has confirmation policy field'],
  ['id="kwc-game-recruitment-confirm-mode"', 'web create has confirmation selector'],
  ['recruitmentConfirmField.hidden = !isRecruitment || (recruitmentBlockMultiple && recruitmentBlockMultiple.checked)', 'confirmation mode is hidden when multiple applications are blocked'],
  ['recruitmentAllowMultipleApplications:selectedType === "recruitment" && content.querySelector("#kwc-game-recruitment-block-multiple")?.checked !== true', 'web submits application policy'],
  ['recruitmentConfirmMode:selectedType === "recruitment" && content.querySelector("#kwc-game-recruitment-block-multiple")?.checked !== true', 'web forces single confirmation when multi-application is off'],
  ['game.recruitmentAllowMultipleApplications === true', 'web detail consumes application policy'],
  ['game.recruitmentApplications', 'web detail consumes multiple viewer applications'],
  ['data-game-withdraw-role', 'web detail exposes role-specific cancellation'],
  ['recruitmentMultipleApplicationsBlocked', 'web detail labels one-application policy'],
  ['recruitmentConfirmSingle', 'web detail labels single-confirm policy'],
  ['recruitmentConfirmMulti', 'web detail labels multi-confirm policy'],
]) has(games, needle, msg);
notHas(games, 'Example: Front line:1', 'old English role example is absent');
notHas(games, '예시:', 'hard-coded Korean example prefix is absent from recruitment UI source');
has(games, 'recruitmentRolesPlaceholderText()', 'recruitment UI uses normalized role placeholder helper');
has(games, 'game.recruitmentRolesPlaceholderV2', 'recruitment UI uses versioned placeholder key to bypass stale cached language values');
has(games, 'ko:"역할1\\n역할2\\n역할3"', 'Korean built-in role placeholder is role-name-only');
notHas(games, 'game.recruitmentRolesPlaceholder", "Role 1', 'old unversioned placeholder key is not used by live recruitment form');

for (const [needle, msg] of [
  ['mobilePickerBackedUploadEnvironment', 'mobile picker-backed upload detection exists'],
  ['async function snapshotPickerFiles', 'mobile file snapshot helper exists'],
  ['return Promise.all(files.map(async (file, index)', 'all selected mobile files are materialized before upload starts'],
  ['const bytes = await file.arrayBuffer()', 'mobile picker content is eagerly read'],
  ['return new File([bytes], name', 'stable File snapshots are created'],
  ['const files = await snapshotPickerFiles(input.files, "chat-file-picker")', 'ordinary public/DM/group picker uses eager snapshots'],
  ['Never silently drop a selected file', 'snapshot failure retains selected file for normal error reporting'],
]) has(uploads, needle, msg);
has(admin, 'const files = await snapshotPickerFiles(input.files, "admin-emoji-picker")', 'administrator emoji picker uses the same mobile snapshot path');

for (const [needle, msg] of [
  ['installMobileKeyboardViewportGuard', 'mobile keyboard viewport guard installed'],
  ['mobileKeyboardEnvironment', 'mobile environment detection exists'],
  ['/Android|iPhone|iPad|iPod|Mobile|Phone/i.test(ua)', 'mobile environment explicitly recognizes Android/iPhone/iPad families'],
  ['/Macintosh/i.test(ua) && Number(navigator.maxTouchPoints || 0) > 1', 'desktop-style iPadOS Macintosh UA remains mobile by touch capability'],
  ['parentWindow.visualViewport', 'add-on uses parent visual viewport'],
  ['rememberFrame(frame)', 'pre-keyboard iframe geometry is captured'],
  ['restoreFrame()', 'iframe geometry restore path exists'],
  ['keyboardChatSession = captureKeyboardChatSession(event.target)', 'pre-keyboard active chat session is captured'],
  ['anchor.atBottom === true', 'pre-keyboard bottom-follow state is captured per active conversation'],
  ['restoreChatViewAnchorNow(session.type, session.anchor)', 'non-bottom history anchor is restored across keyboard geometry changes'],
  ['else box.scrollTop = box.scrollHeight', 'DM/group bottom-follow tracks keyboard geometry changes'],
  ['box.scrollTop = box.scrollHeight', 'bottom-follow is restored after viewport change'],
  ['forceStandaloneMobileMaximized(root)', 'standalone mobile stays visual-viewport locked'],
  ['minimized: !!state.minimized', 'standalone drag records minimized state'],
  ['root.classList.add("kwc-minimized-positioned")', 'standalone minimized window remains draggable'],
  ['root.style.setProperty("--kwc-minimized-left"', 'minimized left coordinate is transient CSS state'],
  ['if (!state.dragStart.minimized)', 'minimized standalone drag bypasses normal position persistence'],
]) has(frame, needle, msg);
for (const [needle, msg] of [
  ['state.publicMinimizeViewAnchor = captureChatViewAnchor("public")', 'minimize captures public message anchor'],
  ['root.classList.remove("kwc-minimized-positioned")', 'restore discards transient minimized position'],
  ['root.style.removeProperty("--kwc-minimized-left")', 'restore clears transient minimized left'],
  ['root.style.removeProperty("--kwc-minimized-top")', 'restore clears transient minimized top'],
]) has(rootAuth, needle, msg);
has(viewState, 'if (type === "public" && state.minimized) return false;', 'minimized public view is not persisted as normal scroll state');
has(privateWindows, '&& !mobileKeyboardEnvironment()', 'mobile/tablet Standalone never enables desktop DM/Group multi-window from viewport size alone');
has(privateWindows, 'window.innerWidth >= Number(state.privateMultiWindowMinWidth || 900)', 'desktop private multi-window still retains width threshold');
has(privateWindows, 'window.innerHeight >= Number(state.privateMultiWindowMinHeight || 480)', 'desktop private multi-window still retains height threshold');
has(standaloneCss, '#kwc-root.kwc-standalone-mode.kwc-minimized.kwc-minimized-positioned', 'standalone CSS supports transient minimized drag position');
has(standaloneCss, 'left: var(--kwc-minimized-left, 0px) !important;', 'transient minimized left overrides corner snap while dragging');
has(standaloneCss, 'top: var(--kwc-minimized-top, 0px) !important;', 'transient minimized top overrides corner snap while dragging');

const langExpected = {
  'en-US': ['Role 1', 'Role 2', 'Role 3'],
  'ko-KR': ['역할1', '역할2', '역할3'],
  'ja-JP': ['役割1', '役割2', '役割3'],
  'zh-CN': ['角色1', '角色2', '角色3'],
};
for (const lang of Object.keys(langExpected)) {
  const text = read(`kwc-platform-bukkit/src/main/resources/lang/${lang}.yml`);
  for (const key of ['recruitmentDuplicatePolicy','recruitmentBlockMultipleApplications','recruitmentBlockMultipleApplicationsHelp','recruitmentMultipleApplicationsBlocked','recruitmentConfirmPolicy','recruitmentConfirmSingle','recruitmentConfirmMulti','recruitmentConfirmHelp','myRecruitmentApplications','recruitmentRolesPlaceholderV2']) {
    has(text, `${key}:`, `${lang} has ${key}`);
  }
  for (const sample of langExpected[lang]) has(text, sample, `${lang} placeholder contains ${sample}`);
  notHas(text, 'Example: Front line:1', `${lang} does not contain old role example`);
  if (lang === 'ko-KR') notHas(text, '예시:', 'Korean bundle does not prefix the recruitment role placeholder with 예시');
}

has(forge1194, "1.19.4-45.3.12", 'Forge 1.19.4 dependency retains validated 45.3.12 pin');
has(forge1194, "forge_version:'45.3.12'", 'Forge 1.19.4 generated metadata retains 45.3.12 pin');
has(forgeValidator, "'1.19.4'  = '45.3.12'", 'Forge validation map retains 45.3.12 pin');
notHas(forge1194, '45.3.22', 'invalid Forge 45.3.22 pin is absent from 1.19.4 target');

const adapters = [
  'kwc-adapter-bluemap/src/main/resources/web/chat.js',
  'kwc-adapter-dynmap/src/main/resources/dynmap/chat.js',
  'kwc-adapter-liveatlas/src/main/resources/liveatlas/chat.js',
  'kwc-adapter-overviewer/src/main/resources/overviewer/chat.js',
  'kwc-adapter-pl3xmap/src/main/resources/pl3xmap/chat.js',
  'kwc-adapter-squaremap/src/main/resources/squaremap/chat.js',
  'kwc-adapter-unmined/src/main/resources/unmined/chat.js',
];
for (const wrapper of adapters) {
  const text = read(wrapper);
  has(text, 'let frameMinimizeRestoreRect = null;', `${wrapper} stores normal pre-minimize frame geometry transiently`);
  has(text, 'if (!chatFrame || standaloneMode || frameMinimized) return;', `${wrapper} never persists minimized parent frame position`);
  has(text, 'frameMinimizeRestoreRect = {left: oldRect.left, top: oldRect.top, width: oldRect.width, height: oldRect.height}', `${wrapper} captures normal geometry before collapse`);
  has(text, 'if (restore) applyFramePosition(restore.left, restore.top);', `${wrapper} restores normal pre-minimize coordinates after expand`);
  has(text, 'installMobileKeyboardViewportGuard', `${wrapper} embeds mobile keyboard fix`);
  has(text, 'recruitmentAllowMultipleApplications', `${wrapper} embeds recruitment application policy UI`);
}
const standaloneWrapper = read('kwc-standalone-frontend/src/main/resources/standalone/chat.js');
has(standaloneWrapper, 'installMobileKeyboardViewportGuard', 'Standalone wrapper embeds mobile keyboard fix');
has(standaloneWrapper, 'recruitmentAllowMultipleApplications', 'Standalone wrapper embeds recruitment application policy UI');
has(standaloneWrapper, 'kwc-minimized-positioned', 'Standalone wrapper embeds transient minimized drag CSS/JS');

console.log(`KWC_532_CP4_RECRUITMENT_MINIMIZE_PASS assertions=${assertions}`);
