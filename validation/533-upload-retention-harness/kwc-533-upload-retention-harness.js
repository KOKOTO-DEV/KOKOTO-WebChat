const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
let assertions = 0;
function ok(v, m) { assertions++; if (!v) throw new Error(m); }
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
const server = read('kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java');
const groups = read('kwc-core/src/main/java/dev/kokoto/webchat/GroupChatStore.java');
const stream = read('frontend/inner/60-theme-config-stream.js');
const config = read('kwc-platform-bukkit/src/main/resources/config.yml');
const semantics = read('distribution/config-setting-semantics-5.3.0.tsv');

ok(/private ScheduledExecutorService maintenanceExecutor;/.test(server), 'periodic maintenance executor missing');
ok(/startMaintenanceLifecycle\(\);/.test(server), 'maintenance lifecycle is not started');
ok(/scheduleWithFixedDelay\([\s\S]*?cleanupOldUploads\(\);[\s\S]*?cleanupOldExternalMediaCache\(\);[\s\S]*?1L, 1L, TimeUnit\.HOURS/.test(server), 'hourly upload/cache retention cleanup missing');
ok(/maintenanceExecutor\.shutdownNow\(\)/.test(server), 'maintenance executor not stopped');
ok(/private void cleanupOldExternalMediaCache\(\) \{[\s\S]*?if \(config\.externalMediaCacheRetentionDays <= 0\) return;/.test(server), 'external cache retention must not depend on cache enable state');
const cleanup = /private void cleanupOldUploads\(\) \{([\s\S]*?)\n    \}/.exec(server);
ok(cleanup, 'cleanupOldUploads missing');
ok(!/!config\.uploadEnabled/.test(cleanup[1]), 'age retention must continue even when new uploads are disabled');
ok(!/uploadNameReferencedAnywhere/.test(cleanup[1]), 'age retention must not be extended by ordinary message references');
ok(/protectedPinnedUploads\.contains\(uploadName\)/.test(cleanup[1]), 'age retention must preserve pinned uploads');
ok(/private List<String> allPinnedMessageTexts\(\)[\s\S]*?storage\.pinnedMessageTexts\(\)[\s\S]*?host\.groupChats\(\)\.pinnedMessageTexts\(\)/.test(server), 'public/group pinned snapshots must be combined');
ok(/public synchronized List<String> pinnedMessageTexts\(\)[\s\S]*?SELECT body FROM group_pins/.test(groups), 'group pin body snapshot accessor missing');
ok(/for \(String text : allPinnedMessageTexts\(\)\)/.test(server), 'upload/cache reference preservation must use all pins');
ok(/m\.put\("uiResumeRefreshSkipUnchanged", c\.uiResumeRefreshSkipUnchanged\)/.test(server), 'skip-unchanged config not exposed to browser');
ok(/skipIfUnchanged: c\.uiResumeRefreshSkipUnchanged !== false/.test(stream), 'browser resume refresh ignores skip-unchanged setting');
ok(/whitespace becomes -/.test(config), 'filename whitespace normalization not documented in config');
ok(/Normal message references do not extend retention/.test(config), 'retention semantics not documented in config');
ok(/even when normal messages still reference them/.test(semantics), 'retention semantics TSV not updated');
ok(/converts whitespace runs to hyphens/.test(semantics), 'filename semantics TSV not updated');
console.log(`KWC_533_UPLOAD_RETENTION_PASS assertions=${assertions}`);
