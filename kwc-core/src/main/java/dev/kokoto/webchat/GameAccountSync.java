// KWC 파일 안내 / KWC file guide
// Minecraft 접속 시 UUID 기반 게임 계정을 보완하고 게임 권한에 따라 KWC 역할을 동기화한다. 수동 역할 지정은 보존한다.
// Provisions UUID-scoped Minecraft identities on join and synchronizes permission-managed roles without overriding manual role assignments.

package dev.kokoto.webchat;

/**
 * Register Minecraft UUID identities independently of browser login and reconcile
 * only roles previously granted by Minecraft permissions. Call on the game thread.
 */
public final class GameAccountSync {
    private GameAccountSync() {}

    public static void refresh(WebChatStorage storage, PlatformAdapter platform, ConfigValues config) {
        if (storage == null || platform == null) return;
        for (PlatformPlayer player : platform.onlinePlayers()) refreshOne(storage, platform, config, player);
    }

    public static void refreshOne(WebChatStorage storage, PlatformAdapter platform,
                                  ConfigValues config, PlatformPlayer player) {
        if (storage == null || platform == null || player == null || player.uuid() == null) return;
        String uuid = player.uuid().toString();
        storage.ensureGameAccount(uuid, player.name(), player.displayName());
        boolean admin = config != null && config.autoAdminFromPermission
                && platform.hasPermission(player.uuid(), config.adminPermission);
        storage.synchronizeGamePermission(uuid, admin);
    }
}
