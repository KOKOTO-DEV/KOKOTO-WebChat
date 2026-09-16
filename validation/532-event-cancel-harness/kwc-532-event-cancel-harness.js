const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
let assertions = 0;
function check(value, message) { assertions++; if (!value) throw new Error(message); }
function has(text, needle, message) { check(text.includes(needle), message + ` [missing: ${needle}]`); }
const ui = fs.readFileSync(path.join(root, 'frontend/inner/85-chat-games.js'), 'utf8');
const server = fs.readFileSync(path.join(root, 'kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java'), 'utf8');
const manager = fs.readFileSync(path.join(root, 'kwc-core/src/main/java/dev/kokoto/webchat/ChatGameManager.java'), 'utf8');
const command = fs.readFileSync(path.join(root, 'kwc-core/src/main/java/dev/kokoto/webchat/GameCommandService.java'), 'utf8');
has(ui, 'id="kwc-game-cancel-participation"', 'event detail exposes participation-cancel button');
has(ui, 'act("cancel")', 'web cancellation uses canonical game action');
has(ui, 'game.status === "open" || (type === "lottery" && game.status === "ready")', 'web permits lottery cancellation from reversible ready state');
has(server, '!"cancel".equals(action)', 'remote action allow-list knows cancel action');
has(server, 'cancelChatGameParticipation(gameId, ctx.account.uuid)', 'local web route cancels participation');
has(server, 'cancelChatGameParticipation(gameId, remoteViewer)', 'Relay route cancels participation on origin server');
has(server, 'publishChatGameUpdate("cancel", result)', 'cancellation publishes live event update');
has(manager, 'public synchronized Result cancelParticipation(String gameId, String uuid)', 'manager exposes ID-addressed cancellation');
has(manager, 'game.winners.removeIf(uuid::equals)', 'first-come provisional winner is removed on cancellation');
has(manager, 'game.status.equals("ready") && game.participants.size() < game.maxParticipants', 'full lottery reopens when a slot is vacated');
has(command, 'action.equals("cancel")', 'game command supports participation cancellation');
has(command, '"cancel"', 'game completion/help surface includes cancel');

has(ui, 'id="kwc-game-cancel-vote"', 'poll detail exposes vote-cancel button when policy allows it');
has(ui, 'act("unvote")', 'web vote cancellation uses dedicated canonical action');
has(ui, 'id="kwc-game-poll-allow-cancel" checked', 'poll creation enables vote cancellation by default');
has(server, '!"unvote".equals(action)', 'remote action allow-list knows unvote action');
has(server, 'cancelPollVote(gameId, ctx.account.uuid)', 'local web route cancels one poll vote');
has(server, 'cancelPollVote(gameId, remoteViewer)', 'Relay route cancels one poll vote on origin server');
has(server, 'publishChatGameUpdate("unvote", result)', 'vote cancellation publishes live event update');
has(manager, 'boolean pollAllowCancel = true', 'poll cancellation defaults on for new and legacy-compatible events');
has(manager, 'public synchronized Result cancelVote(String gameId, String uuid)', 'manager exposes ID-addressed vote cancellation');
has(manager, 'game.pollVotes.remove(uuid)', 'vote cancellation removes voter selection set');
has(manager, 'game.participants.remove(uuid)', 'vote cancellation removes voter identity from participant projection');
has(command, 'action.equals("unvote")', 'game command supports vote cancellation');
has(command, '[cancel|no-cancel]', 'game poll creation exposes cancellation policy');

for (const locale of ['en-US','ko-KR','ja-JP','zh-CN']) {
  const lang = fs.readFileSync(path.join(root, `kwc-platform-bukkit/src/main/resources/lang/${locale}.yml`), 'utf8');
  has(lang, 'cancelParticipation:', `${locale} includes web cancel label`);
  has(lang, 'error.not_joined:', `${locale} includes not-joined web error`);
  has(lang, 'gameParticipationCancelled:', `${locale} includes game-command cancellation result`);
  has(lang, 'pollAllowCancel:', `${locale} includes poll cancellation policy label`);
  has(lang, 'cancelVote:', `${locale} includes web cancel-vote label`);
  has(lang, 'gameVoteCancelled:', `${locale} includes game-command vote-cancel result`);
  has(lang, 'error.vote_cancel_unavailable:', `${locale} includes vote-cancel-disabled web error`);
}
console.log(`KWC_532_EVENT_CANCEL_PASS assertions=${assertions}`);
