// [KWC 유지보수 주석 / KWC maintenance notes]
// 5.3.3 삭제 메시지 알림함 cleanup이 모든 서버/명령/Relay 경계에 연결됐는지 정적으로 검증한다.
// Statically verifies that 5.3.3 deleted-message inbox cleanup is wired through every server, command, and Relay boundary.
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
let assertions = 0;
function read(rel){ return fs.readFileSync(path.join(root, rel), 'utf8'); }
function check(v,m){ assertions++; if(!v) throw new Error(m); }
function has(text, token, m){ check(text.includes(token), m); }

const web = read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
const pref = read('kwc-core/src/main/java/dev/kokoto/webchat/UserPreferenceStore.java');
const dm = read('kwc-core/src/main/java/dev/kokoto/webchat/DirectMessageStore.java');
const game = read('kwc-core/src/main/java/dev/kokoto/webchat/GameCommandService.java');
const bukkitCmd = read('kwc-platform-bukkit/src/main/java/dev/kokoto/webchat/KwcCommand.java');
const relayHosts = [
  'kwc-platform-bukkit/src/main/java/dev/kokoto/webchat/BukkitRelayHost.java',
  'kwc-platform-fabric/src/common/java/dev/kokoto/webchat/fabric/FabricRelayHost.java',
  'kwc-platform-neoforge/src/common/java/dev/kokoto/webchat/neoforge/NeoForgeRelayHost.java',
  'kwc-platform-forge/src/common/java/dev/kokoto/webchat/forge/ForgeRelayHost.java'
].map(read);

has(pref, 'purgeNotificationInboxTarget', 'store exposes exact-target purge');
has(pref, 'dmThread.equals(p.getProperty(base + "dmThreadId", ""))', 'DM purge binds thread and message id');
has(pref, 'groupRoom.equals(p.getProperty(base + "groupRoomId", ""))', 'group purge binds room and message id');
has(web, 'pruneMissingNotificationInboxTargets(ctx.account)', 'GET prunes stale persisted notification targets');
has(web, 'hasStableNotificationTarget(body) && !notificationInboxTargetExists(ctx.account, body)', 'add pre-validates stable target');
has(web, 'result.ok() && hasStableNotificationTarget(body) && !notificationInboxTargetExists(ctx.account, body)', 'add post-validates stable target against delete race');
has(web, 'purgeDeletedMessageNotifications(id, "", "", "", "")', 'public delete purges public inbox target');
has(web, 'purgeDeletedMessageNotifications("", plan.threadId, Long.toString(messageId), "", "")', 'web DM delete purges DM inbox target');
has(web, 'purgeDeletedMessageNotifications("", "", "", result.roomId, Long.toString(result.messageId))', 'group delete purges group inbox target');
has(dm, 'public long messageId;', 'relay delete result exposes receiver-local message id');
has(game, 'current.purgeDeletedMessageNotifications', 'shared game-command DM delete purges inbox');
has(bukkitCmd, 'server.purgeDeletedMessageNotifications', 'Bukkit DM command delete purges inbox');
relayHosts.forEach((text, i) => has(text, 'purgeDeletedMessageNotifications("", applied.threadId, Long.toString(applied.messageId), "", "")', `relay host ${i+1} purges receiver-local DM inbox target`));

console.log(`KWC_533_NOTIFICATION_DELETE_SOURCE_PASS assertions=${assertions}`);
