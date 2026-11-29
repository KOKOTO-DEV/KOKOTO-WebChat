package dev.kokoto.webchat;

/* KWC 파일 안내 / KWC file guide
 * Relay 서버별 legacy 개인 차단 키가 실제 UUID 하나로 통합·마이그레이션되는지 검증한다.
 * Verifies that legacy server-scoped personal-block keys collapse and migrate to one real UUID.
 */
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public final class UuidBlockPreferencesHarness {
    private static int assertions = 0;
    private static void check(boolean value, String message) {
        assertions++;
        if (!value) throw new IllegalStateException("FAIL: " + message);
    }
    public static void main(String[] args) throws Exception {
        Path root = Files.createTempDirectory("kwc-uuid-block-");
        UserPreferenceStore store = new UserPreferenceStore(root, CoreLogger.of(x -> {}, x -> {}));
        Account account = new Account();
        account.id = "tester";
        account.uuid = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
        account.username = "tester";
        String target = "12345678-1234-1234-1234-123456789abc";
        String main = "remote~main~" + target;
        String sub = "remote~sub~" + target;

        check(store.setUserBlocked(account, main, true).ok(), "legacy main remote block accepted");
        check(store.isUserBlocked(account, target), "local uuid sees remote block");
        check(store.isUserBlocked(account, sub), "other relay server sees same block");
        check(store.blockedUsers(account).equals(List.of(target)), "blocked list collapses to one uuid");
        check(store.setUserBlocked(account, sub, true).ok(), "second relay server block is idempotent");
        check(store.blockedUsers(account).equals(List.of(target)), "second relay server does not duplicate entry");

        Path pref = Files.list(root.resolve("user-preferences")).filter(p -> p.toString().endsWith(".properties")).findFirst().orElseThrow();
        String raw = Files.readString(pref);
        check(raw.contains("privacy.blockedUsers=" + target), "persisted block is canonical uuid");
        check(!raw.contains("remote~main~") && !raw.contains("remote~sub~"), "server-scoped legacy ids are not persisted");

        check(store.setUserBlocked(account, sub, false).ok(), "unblock through any relay identity succeeds");
        check(store.blockedUsers(account).isEmpty(), "uuid-wide unblock removes account block");
        System.out.println("KWC_533_UUID_BLOCK_PREFS_PASS assertions=" + assertions);
    }
}
