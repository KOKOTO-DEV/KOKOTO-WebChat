/* KWC 파일 안내 / KWC file guide
 * 5.3.2 계정 공통 알림함의 저장·중복 제거·읽음·비우기·재시작 영속성을 검증한다.
 * Validates 5.3.2 account-wide notification-inbox persistence, de-duplication, read/clear state, and reload behavior.
 *
 * 이 harness는 브라우저별 localStorage가 아니라 UserPreferenceStore가 canonical 상태인지 회귀 검증한다.
 * This harness guards that UserPreferenceStore, not per-browser localStorage, is the canonical inbox state.
 */
import dev.kokoto.webchat.Account;
import dev.kokoto.webchat.UserPreferenceStore;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

public final class NotificationInboxHarness {
    private static int assertions = 0;
    private static void check(boolean value, String message) {
        assertions++;
        if (!value) throw new AssertionError(message);
    }
    @SuppressWarnings("unchecked")
    private static List<Map<String,Object>> items(Map<String,Object> inbox) {
        return (List<Map<String,Object>>) inbox.get("items");
    }
    private static long n(Map<String,Object> map, String key) {
        Object value = map.get(key);
        return value instanceof Number ? ((Number)value).longValue() : Long.parseLong(String.valueOf(value));
    }
    private static boolean b(Map<String,Object> map, String key) {
        Object value = map.get(key);
        return value instanceof Boolean ? (Boolean)value : Boolean.parseBoolean(String.valueOf(value));
    }

    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("kwc-inbox-harness");
        Account account = new Account();
        account.id = "owner";
        account.username = "Owner";
        account.uuid = "11111111-1111-4111-8111-111111111111";

        UserPreferenceStore store = new UserPreferenceStore(root, null);
        Map<String,Object> notificationPrefs = store.notificationPreferences(account, null);
        check(Boolean.TRUE.equals(notificationPrefs.get("removeReadInboxItems")), "remove-on-read inbox policy defaults enabled");
        UserPreferenceStore.SaveResult savedPrefs = store.saveNotificationPreferences(account, Map.of("removeReadInboxItems", "false"), null);
        check(savedPrefs.ok(), "remove-on-read preference saves");
        check(Boolean.FALSE.equals(savedPrefs.value().get("removeReadInboxItems")), "remove-on-read preference may be disabled");
        store.saveNotificationPreferences(account, Map.of("removeReadInboxItems", "true"), null);
        Map<String,Object> initial = store.notificationInbox(account);
        check(items(initial).isEmpty(), "new account inbox starts empty");
        check(n(initial, "readAt") == 0L, "new account readAt starts zero");
        check(n(initial, "revision") == 0L, "new account revision starts zero");

        long targetEventTime = System.currentTimeMillis() - 120_000L;
        UserPreferenceStore.SaveResult sourceTimed = store.addNotificationInboxItem(account, Map.of(
                "time", Long.toString(targetEventTime),
                "type", "dm",
                "title", "Messages: Timed",
                "body", "older target",
                "dmThreadId", "thread-timed",
                "dmMessageId", "dm-timed",
                "tag", "kwc-dm-thread-timed"
        ));
        check(sourceTimed.ok(), "source-timed notification save succeeds");
        check(items(sourceTimed.value()).stream().anyMatch(x -> n(x, "time") == targetEventTime), "source target/event timestamp is preserved instead of server discovery time");
        String sourceTimedId = String.valueOf(items(sourceTimed.value()).stream().filter(x -> n(x, "time") == targetEventTime).findFirst().orElseThrow().get("id"));
        store.deleteNotificationInboxItems(account, sourceTimedId);

        UserPreferenceStore.SaveResult first = store.addNotificationInboxItem(account, Map.of(
                "type", "dm",
                "title", "Messages: Alice",
                "body", "hello",
                "dmThreadId", "thread-a",
                "dmMessageId", "dm-1",
                "tag", "kwc-dm-thread-a"
        ));
        check(first.ok(), "first notification save succeeds");
        check(items(first.value()).size() == 1, "first notification stored");
        long firstTime = n(items(first.value()).get(0), "time");
        long firstRevision = n(first.value(), "revision");
        check(firstTime > 0L, "canonical item uses server timestamp");
        check(firstRevision > 0L, "first mutation bumps revision");
        check(!b(items(first.value()).get(0), "read"), "new notification starts unread");

        UserPreferenceStore.SaveResult duplicate = store.addNotificationInboxItem(account, Map.of(
                "type", "dm",
                "title", "Messages: Alice",
                "body", "hello",
                "dmThreadId", "thread-a",
                "dmMessageId", "dm-1",
                "tag", "kwc-dm-thread-a"
        ));
        check(duplicate.ok(), "duplicate add is idempotent");
        check(items(duplicate.value()).size() == 1, "same stable message is not duplicated across clients");
        check(n(duplicate.value(), "revision") == firstRevision, "deduplicated add does not create a fake revision");

        String firstId = String.valueOf(items(first.value()).get(0).get("id"));
        UserPreferenceStore.SaveResult oneRead = store.markNotificationInboxItemsRead(account, firstId);
        check(oneRead.ok(), "per-item mark-read succeeds");
        check(b(items(oneRead.value()).get(0), "read"), "targeted item becomes read");
        check(n(oneRead.value(), "readAt") == 0L, "per-item read does not advance global readAt");
        long oneReadRevision = n(oneRead.value(), "revision");
        check(oneReadRevision > firstRevision, "per-item read bumps revision");

        UserPreferenceStore.SaveResult read = store.markNotificationInboxRead(account);
        check(read.ok(), "mark-all-read succeeds");
        long readAt = n(read.value(), "readAt");
        check(readAt >= firstTime, "mark-all-read covers all currently stored items");
        check(n(read.value(), "revision") > oneReadRevision, "mark-all-read bumps revision");

        UserPreferenceStore.SaveResult second = store.addNotificationInboxItem(account, Map.of(
                "type", "group",
                "title", "Raid · Bob",
                "body", "ready",
                "groupRoomId", "room-1",
                "groupMessageId", "group-2",
                "tag", "kwc-group-room-1"
        ));
        check(second.ok(), "second notification save succeeds");
        check(items(second.value()).size() == 2, "second distinct notification retained");
        long secondTime = n(items(second.value()).get(0), "time");
        check(secondTime > readAt, "notification arriving after mark-all-read is newer than the global marker even within same millisecond");
        check(!b(items(second.value()).get(0), "read"), "newer notification remains unread after prior mark-all-read");

        UserPreferenceStore reloaded = new UserPreferenceStore(root, null);
        check(Boolean.TRUE.equals(reloaded.notificationPreferences(account, null).get("removeReadInboxItems")), "remove-on-read preference persists across reload");
        Map<String,Object> persisted = reloaded.notificationInbox(account);
        check(items(persisted).size() == 2, "inbox survives store reload");
        check(n(persisted, "readAt") == readAt, "read marker survives store reload");
        check(!b(items(persisted).get(0), "read"), "new unread item remains unread after reload");
        check(b(items(persisted).get(1), "read"), "older read item remains read after reload");

        String secondId = String.valueOf(items(persisted).get(0).get("id"));
        UserPreferenceStore.SaveResult deletedOne = reloaded.deleteNotificationInboxItems(account, secondId);
        check(deletedOne.ok(), "targeted delete succeeds");
        check(items(deletedOne.value()).size() == 1, "targeted delete removes only one notification");
        check(items(deletedOne.value()).stream().noneMatch(x -> secondId.equals(String.valueOf(x.get("id")))), "targeted deleted id is absent");

        long legacyTime = Math.max(1L, firstTime - 10_000L);
        UserPreferenceStore.SaveResult migrated = reloaded.addNotificationInboxItem(account, Map.of(
                "time", Long.toString(legacyTime),
                "type", "system",
                "title", "Legacy browser item",
                "body", "import me",
                "tag", "legacy-test"
        ));
        check(migrated.ok(), "legacy timestamp import succeeds");
        check(items(migrated.value()).stream().anyMatch(x -> n(x, "time") == legacyTime), "legacy import preserves original timestamp");
        check(n(items(migrated.value()).get(items(migrated.value()).size() - 1), "time") == legacyTime, "older migrated item is inserted by timestamp instead of displacing newer canonical items");
        int migratedCount = items(migrated.value()).size();
        UserPreferenceStore.SaveResult migratedAgain = reloaded.addNotificationInboxItem(account, Map.of(
                "time", Long.toString(legacyTime),
                "type", "system",
                "title", "Legacy browser item",
                "body", "import me",
                "tag", "legacy-test"
        ));
        check(items(migratedAgain.value()).size() == migratedCount, "retrying legacy import is idempotent");

        long beforeMergeRevision = n(migratedAgain.value(), "revision");
        UserPreferenceStore.SaveResult mergedRead = reloaded.mergeNotificationInboxReadAt(account, legacyTime);
        check(mergedRead.ok(), "legacy read marker merge succeeds");
        check(n(mergedRead.value(), "readAt") >= readAt, "legacy read merge never moves canonical marker backwards");
        check(n(mergedRead.value(), "revision") == beforeMergeRevision, "older legacy read marker does not create a fake revision");

        UserPreferenceStore.SaveResult cleared = reloaded.clearNotificationInbox(account);
        check(cleared.ok(), "clear succeeds");
        check(items(cleared.value()).isEmpty(), "clear removes all inbox items");
        check(n(cleared.value(), "readAt") >= secondTime, "clear marks every prior item read");
        check(n(cleared.value(), "revision") > n(second.value(), "revision"), "clear bumps revision");

        System.out.println("KWC_532_NOTIFICATION_INBOX_PASS assertions=" + assertions);
    }
}
