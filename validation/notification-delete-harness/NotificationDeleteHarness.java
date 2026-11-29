/* KWC 파일 안내 / KWC file guide
 * 5.3.3 삭제 메시지와 계정 공통 알림함의 exact-target lifecycle을 검증하는 Java 회귀 harness다.
 * Java regression harness for the 5.3.3 exact-target lifecycle between deleted messages and the account-wide notification inbox.
 *
 * public/DM/group target 정합성, read 상태와 무관한 purge, no-op revision 안정성을 함께 확인한다.
 * It checks public/DM/group target identity, purge regardless of read state, and no-op revision stability.
 */
package dev.kokoto.webchat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

/** Regression coverage for 5.3.3 deleted-message notification-inbox lifecycle. */
public final class NotificationDeleteHarness {
    private static int assertions;
    private static void check(boolean value, String message) {
        assertions++;
        if (!value) throw new AssertionError(message);
    }
    @SuppressWarnings("unchecked")
    private static List<Map<String,Object>> items(Map<String,Object> inbox) {
        return (List<Map<String,Object>>) inbox.get("items");
    }
    private static boolean has(Map<String,Object> inbox, String field, String value) {
        return items(inbox).stream().anyMatch(x -> value.equals(String.valueOf(x.get(field))));
    }

    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("kwc-533-notification-delete");
        Account account = new Account();
        account.id = "owner";
        account.username = "Owner";
        account.uuid = "11111111-1111-4111-8111-111111111111";
        UserPreferenceStore store = new UserPreferenceStore(root, null);

        store.addNotificationInboxItem(account, Map.of("type","chat","title","Public","messageId","public-1"));
        store.addNotificationInboxItem(account, Map.of("type","dm","title","DM","dmThreadId","thread-a","dmMessageId","12"));
        store.addNotificationInboxItem(account, Map.of("type","group","title","Group","groupRoomId","room-a","groupMessageId","34"));
        store.addNotificationInboxItem(account, Map.of("type","dm","title","Other DM","dmThreadId","thread-b","dmMessageId","12"));
        check(items(store.notificationInbox(account)).size() == 4, "fixture contains four notifications");

        UserPreferenceStore.PurgeResult publicPurge = store.purgeNotificationInboxTarget(account, "public-1", "", "", "", "");
        check(publicPurge.ok() && publicPurge.changed(), "public target purge changes inbox");
        check(!has(publicPurge.inbox(), "messageId", "public-1"), "public deleted target removed");

        String dmId = String.valueOf(items(publicPurge.inbox()).stream()
                .filter(x -> "thread-a".equals(String.valueOf(x.get("dmThreadId"))))
                .findFirst().orElseThrow().get("id"));
        store.markNotificationInboxItemsRead(account, dmId);
        UserPreferenceStore.PurgeResult dmPurge = store.purgeNotificationInboxTarget(account, "", "thread-a", "12", "", "");
        check(dmPurge.ok() && dmPurge.changed(), "read DM target is purged regardless of read state");
        check(items(dmPurge.inbox()).stream().noneMatch(x -> "thread-a".equals(String.valueOf(x.get("dmThreadId"))) && "12".equals(String.valueOf(x.get("dmMessageId")))), "exact DM target removed");
        check(items(dmPurge.inbox()).stream().anyMatch(x -> "thread-b".equals(String.valueOf(x.get("dmThreadId"))) && "12".equals(String.valueOf(x.get("dmMessageId")))), "same numeric DM id in another thread is preserved");

        UserPreferenceStore.PurgeResult groupPurge = store.purgeNotificationInboxTarget(account, "", "", "", "room-a", "34");
        check(groupPurge.ok() && groupPurge.changed(), "group target purge changes inbox");
        check(!has(groupPurge.inbox(), "groupMessageId", "34"), "group deleted target removed");

        long revisionBeforeMiss = ((Number)groupPurge.inbox().get("revision")).longValue();
        UserPreferenceStore.PurgeResult miss = store.purgeNotificationInboxTarget(account, "missing", "", "", "", "");
        check(miss.ok() && !miss.changed(), "missing target is idempotent no-op");
        check(((Number)miss.inbox().get("revision")).longValue() == revisionBeforeMiss, "no-op purge does not create fake revision");

        System.out.println("KWC_533_NOTIFICATION_DELETE_PASS assertions=" + assertions);
    }
}
