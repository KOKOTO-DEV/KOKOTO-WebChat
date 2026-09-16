const fs=require('fs'), path=require('path');
const root=path.resolve(__dirname,'../..'); let assertions=0;
const read=rel=>fs.readFileSync(path.join(root,rel),'utf8');
function check(v,m){assertions++;if(!v)throw new Error('FAIL: '+m)}
function has(t,n,m){check(t.includes(n),m)}
function lacks(t,n,m){check(!t.includes(n),m)}
const typing=read('frontend/inner/120-dm-ui-typing.js');
const dm=read('frontend/inner/110-auth-dm-core.js');
const history=read('frontend/inner/50-public-history-virtual-scroll.js');
const config=read('frontend/inner/60-theme-config-stream.js');
const fav=read('frontend/inner/20-emoji-reactions.js');

has(typing,'function personallyBlockedTypingEntry(entry)','typing has personal-block predicate');
has(typing,'if (personallyBlockedTypingEntry(data)) return;','blocked typing events are discarded before state insertion');
has(typing,'if (personallyBlockedTypingEntry(value)) return false;','public typing list filters blocked users');
has(typing,'!personallyBlockedTypingEntry(entry)','DM typing hides blocked users');
has(typing,'!personallyBlockedTypingEntry(value) && String(value.roomId || "")','group typing hides blocked users');
has(typing,'function purgePersonallyBlockedTypingEntries()','typing state can purge newly blocked users immediately');
has(dm,'purgePersonallyBlockedTypingEntries();','block preference updates purge typing immediately');
has(dm,'const publicAnchor = keepBottom ? null : captureScrollAnchor(publicBox, {','block/unblock captures public history anchor before state transition');
has(dm,'excludePersonalBlockId: blocked === true ? normalized : ""','blocking excludes soon-to-hide target rows from the anchor');
has(dm,'anchor: publicAnchor','block/unblock render restores captured anchor');
has(history,'if (isPersonallyBlockedMessage(msg)) return 0;','blocked public messages consume zero virtual-scroll height');
has(history,'if (el.classList.contains("kwc-personally-blocked") || isPersonallyBlockedMessage(msg)) continue;','blocked rows never overwrite measured height cache');
has(history,'if (el.classList.contains("kwc-personally-blocked")) continue;','blocked rows are excluded from anchor/range observation');
has(history,'if (index >= 0 && isPersonallyBlockedMessage(state.messages[index])) continue;','transition-time block state is excluded from visible-range protection before DOM class reconciliation');
has(history,'function captureScrollAnchor(box, options = {})','scroll anchors support transition-time block exclusion');
has(history,'if (!el || el.classList.contains("kwc-personally-blocked")) return false;','anchor restore refuses hidden blocked rows');
has(dm,'label: plainLegacyText(item && (item.label || item.displayName || item.username))','loaded block-list labels strip Minecraft formatting client-side');
has(dm,'const label = plainLegacyText(String(item && (item.label || item.displayName || item.username) || uuid)).trim() || uuid;','rendered block-list labels are always plain text');
has(dm,'normalized.startsWith("remote~")','already-canonical remote block ids stay server-scoped');
has(dm,'return normalizedPersonalBlockId(`remote~${serverId}~${playerUuid}`);','relayed public messages reconstruct the same server-scoped block id as remote profiles');

has(config,'const previousEmojiFavoritesStorage = state.emojiFavoritesStorage;','config refresh tracks previous favorite storage mode');
has(config,'const previousEmojiFavoritesLoaded = state.emojiFavoritesLoaded === true;','config refresh tracks whether account favorites were actually loaded');
has(config,'previousEmojiFavoritesStorage !== "account" || !previousEmojiFavoritesLoaded','account favorites only clear on real storage/init transition');
has(config,'state.emojiFavorites = limitEmojiFavoriteIds(state.emojiFavorites);\n          state.emojiFavoritesLoaded = true;','loaded account favorites survive normal config refresh');
lacks(config,'if (!state.emojiFavoritesEnabled || state.emojiFavoritesStorage === "account") state.emojiFavorites = [];','old unconditional account-favorites wipe removed');
has(fav,'A transient preference read failure must not erase favorites','favorite GET failure preserves last known good state');
lacks(fav,'catch (_) {\n      state.emojiFavorites = [];\n      state.emojiFavoritesLoaded = false;','favorite read failure no longer clears visible favorites');

console.log(`KWC_532_BLOCK_FAVORITES_PASS assertions=${assertions}`);
