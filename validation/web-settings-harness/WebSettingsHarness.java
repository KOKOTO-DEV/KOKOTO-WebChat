import dev.kokoto.webchat.*;
import java.nio.file.*;
import java.util.*;
import java.lang.reflect.*;

/** Standalone CP4m regression, no Minecraft classes or runtime needed. */
public final class WebSettingsHarness {
    private static int checks;
    private static void require(boolean condition, String name) {
        checks++;
        if (!condition) throw new AssertionError(name);
    }
    private static Account account(String id) {
        Account a = new Account();
        a.id = id; a.username = id; a.uuid = UUID.nameUUIDFromBytes(id.getBytes()).toString();
        return a;
    }
    public static void main(String[] args) throws Exception {
        Path tmp = Files.createTempDirectory("kwc-web-settings-test-");
        CoreLogger logger = CoreLogger.of(x->{},x->{throw new RuntimeException(x);});
        UserPreferenceStore store = new UserPreferenceStore(tmp, logger);
        Account alice = account("web:alice");
        Account bob = account("web:bob");
        require(Arrays.stream(UserPreferenceStore.class.getDeclaredMethods()).noneMatch(m -> m.getName().equals("savePresentationPreferences") || m.getName().equals("presentationPreferences")), "no account presentation storage API");
        for (String key : List.of("direct-message.show-retention-indicator", "group-chat.show-retention-indicator", "direct-message.confirm-delete", "group-chat.confirm-leave", "group-chat.confirm-delete", "ui.image-preview-enabled", "emoji.render-size-px", "emoji.picker-size-px")) {
            require(RuntimeSettingsController.SUPPORTED_PATHS.contains(key), "ADMIN setting supported: " + key);
        }

        require(RuntimeSettingsController.SUPPORTED_PATHS.contains("pinned.count-display"), "ADMIN pinned count supported");
        require(RuntimeSettingsController.SUPPORTED_PATHS.contains("group-chat.show-retention-indicator"), "group badge supported");
        require(RuntimeSettingsController.SUPPORTED_PATHS.contains("preview.youtube-click-to-load"), "preview supported");
        require(RuntimeSettingsController.SUPPORTED_PATHS.contains("announcements.minecraft-join.enabled"), "announcement supported");
        require(!RuntimeSettingsController.SUPPORTED_PATHS.contains("direct-message.retention-days"), "no destructive retention edit");
        require(!RuntimeSettingsController.SUPPORTED_PATHS.contains("auth.admin-permission"), "no admin permission editing");

        Path cfg = tmp.resolve("config.yml");
        Files.copy(Path.of(args[0]), cfg);
        ConfigValues c = new ConfigValues();
        c.registrationPasswordMinLength = 12; c.registrationPasswordMaxLength = 128;
        WebChatHost host = (WebChatHost) Proxy.newProxyInstance(WebChatHost.class.getClassLoader(),new Class<?>[]{WebChatHost.class}, (obj,m,a)->switch(m.getName()) {
            case "configValues" -> c;
            case "dataDirectory" -> tmp;
            case "logger" -> logger;
            case "audit" -> null;
            default -> null;
        });
        LinkedHashMap<String,String> updates = new LinkedHashMap<>();
        updates.put("pinned.count-display", "BOTH");
        updates.put("group-chat.show-retention-indicator", "false");
        updates.put("emoji.render-size-px", "48");
        updates.put("announcements.minecraft-join.enabled", "false");
        updates.put("auth.registration-password-min-length", "10");
        updates.put("auth.registration-password-max-length", "140");
        RuntimeSettingsController.BatchResult result = RuntimeSettingsController.setAll(host, updates);
        require(result.ok(), "batch admin save to config.yml: " + result.error());
        require("BOTH".equals(c.pinnedCountDisplay), "pin mode applied runtime");
        require(!c.groupChatShowRetentionBadge, "group badge runtime");
        require(c.emojiRenderSizePx == 48, "emoji size runtime");
        require(c.announcements != null && !c.announcements.get("minecraft-join").enabled, "announcement runtime");
        require(c.registrationPasswordMinLength == 10 && c.registrationPasswordMaxLength == 140, "registration range applied");
        Map<String,String> disk=ConfigTextEditor.readScalars(cfg, updates.keySet());
        require("BOTH".equals(disk.get("pinned.count-display")), "pin mode persisted");
        require("false".equals(disk.get("group-chat.show-retention-indicator")), "badge persisted");
        require(RuntimeSettingsController.snapshotFromDisk(host).ok(), "disk snapshot parse");
        // Equivalent to saving the complete Web Admin settings form, including
        // the settings introduced by this checkpoint.
        Map<String,String> allFormSettings = ConfigTextEditor.readScalars(cfg, RuntimeSettingsController.SUPPORTED_PATHS);
        require(allFormSettings.size() >= 90, "all Web Admin settings have persisted scalar paths");
        RuntimeSettingsController.BatchResult fullSave = RuntimeSettingsController.setAll(host, allFormSettings);
        require(fullSave.ok(), "full admin settings Save succeeds: " + fullSave.error());
        require(!RuntimeSettingsController.setAll(host, Map.of("auth.registration-password-min-length","150","auth.registration-password-max-length","100")).ok(), "invalid password range blocked");
        require(!RuntimeSettingsController.set(host,"pinned.count-display","WAT").ok(), "invalid pin mode blocked");
        require(!RuntimeSettingsController.set(host,"emoji.picker-size-px","3").ok(), "invalid picker size blocked");
        require(!RuntimeSettingsController.set(host,"direct-message.retention-days","0").ok(), "unsupported retention change blocked");
        System.out.println("KWC_WEB_SETTINGS_PASS checks="+checks);
    }
}
