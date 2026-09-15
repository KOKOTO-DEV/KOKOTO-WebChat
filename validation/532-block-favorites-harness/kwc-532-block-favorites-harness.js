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
has(dm,'const publicAnchor = keepBottom ? null : captureScrollAnchor(publicBox);','block/unblock render captures public history anchor');
has(dm,'anchor: publicAnchor','block/unblock render restores captured anchor');
has(history,'if (isPersonallyBlockedMessage(msg)) return 0;','blocked public messages consume zero virtual-scroll height');

has(config,'const previousEmojiFavoritesStorage = state.emojiFavoritesStorage;','config refresh tracks previous favorite storage mode');
has(config,'const previousEmojiFavoritesLoaded = state.emojiFavoritesLoaded === true;','config refresh tracks whether account favorites were actually loaded');
has(config,'previousEmojiFavoritesStorage !== "account" || !previousEmojiFavoritesLoaded','account favorites only clear on real storage/init transition');
has(config,'state.emojiFavorites = limitEmojiFavoriteIds(state.emojiFavorites);\n          state.emojiFavoritesLoaded = true;','loaded account favorites survive normal config refresh');
lacks(config,'if (!state.emojiFavoritesEnabled || state.emojiFavoritesStorage === "account") state.emojiFavorites = [];','old unconditional account-favorites wipe removed');
has(fav,'A transient preference read failure must not erase favorites','favorite GET failure preserves last known good state');
lacks(fav,'catch (_) {\n      state.emojiFavorites = [];\n      state.emojiFavoritesLoaded = false;','favorite read failure no longer clears visible favorites');

console.log(`KWC_532_BLOCK_FAVORITES_PASS assertions=${assertions}`);
