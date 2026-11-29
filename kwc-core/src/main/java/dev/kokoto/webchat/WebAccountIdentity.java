// KWC 파일 안내 / KWC file guide
// Minecraft와 독립된 웹 전용 계정 식별자 및 선택적 web: 로그인 별칭을 담당하며 이름 일치만으로 계정을 병합하지 않는다.
// Manages web-only identities and optional web: login aliases without inferring linked ownership from matching usernames.

package dev.kokoto.webchat;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.UUID;

/** Stable, non-login Minecraft-independent identity for a registered web account.
 * Never infer account ownership from a matching Minecraft username. */
public final class WebAccountIdentity {
    private WebAccountIdentity() {}
    public static boolean isWebAccount(Account account) {
        return account != null && account.id != null && account.id.toLowerCase(Locale.ROOT).startsWith("local:web:")
                && isWebLogin(account.username);
    }
    public static boolean isWebLogin(String username) {
        return username != null && username.toLowerCase(Locale.ROOT).startsWith("web:");
    }
    /** Resolve an optional web-login alias without stealing a matching Minecraft/local account name.
     * Exact and explicitly prefixed logins always retain their original meaning. */
    public static String resolvePasswordLogin(String supplied, boolean allowPrefixlessWebLogin, boolean existingBareAccount) {
        String name = supplied == null ? "" : supplied.trim();
        if (!allowPrefixlessWebLogin || existingBareAccount || !name.matches("[A-Za-z0-9_]{3,16}")) return name;
        return "web:" + name;
    }
    public static String stableUuid(String webLogin) {
        if (!isWebLogin(webLogin)) throw new IllegalArgumentException("Not a web login");
        String canonical = webLogin.trim().toLowerCase(Locale.ROOT);
        return UUID.nameUUIDFromBytes(("kwc:web-identity:v1:" + canonical).getBytes(StandardCharsets.UTF_8)).toString();
    }
}
