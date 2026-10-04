package dev.kokoto.webchat;


/* KWC 파일 안내 / KWC file guide
 * UserPreferenceStore는 KWC 상태를 메모리/JSONL/SQLite 같은 영속 매체에 저장하고 조회하는 계층이다.
 * UserPreferenceStore is a persistence layer storing and reading KWC state from memory, JSONL, SQLite, or another backing store.
 *
 * 조회 visibility와 mutation 권한을 분리하고, transaction/atomic rewrite가 필요한 작업은 중간 실패로 데이터가 반쯤 적용되지 않게 해야 한다.
 * Keep read visibility separate from mutation authorization, and use transactions/atomic rewrites where partial failure could leave inconsistent data.
 */
import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Properties;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Loader-neutral per-account chat preferences.
 *
 * Device-local state (window geometry, minimized state, Push endpoint, etc.) is
 * intentionally never stored here. Visual profiles are portable across KWC
 * servers through a strict flat JSON export/import format, while notification choices, the notification inbox/read marker, typing-indicator visibility, emoji Favorites,
 * and keyword alerts are account-global on each server.
 */
/**
 * KWC 유지보수 안내: 계정에 귀속되는 사용자 preference를 서버 데이터 디렉터리에 저장한다. 테마 profile, 알림 category/알림함, typing visibility, presence Invisible, emoji Favorites가 대상이며 window geometry·minimized·Push endpoint 같은 기기 로컬 상태는 의도적으로 저장하지 않는다.
 *
 * KWC maintenance note: Stores account-scoped user preferences in the server data directory: visual profiles, notification categories/inbox, typing visibility, Invisible presence, and emoji favorites. Device-local state such as window geometry, minimized state, and Push endpoints is intentionally excluded.
 */
public final class UserPreferenceStore {
    public static final int PROFILE_FORMAT_VERSION = 1;
    public static final int MAX_IMPORT_BYTES = 16 * 1024;
    private static final int MAX_PROFILE_NAME = 40;
    private static final int MAX_FONT_FAMILY = 160;
    private static final int MAX_SHADOW = 120;
    private static final int MAX_KEYWORD_TEXT = 4096;
    private static final int MAX_PROFILE_ABOUT = 280;
    private static final Set<String> PROFILE_AVATAR_MODES = Set.of("none", "custom", "minecraft");
    private static final int MAX_BLOCKED_USERS = 500;
    private static final int MAX_NOTIFICATION_INBOX_ITEMS = 100;
    private static final int MAX_NOTIFICATION_INBOX_TITLE = 120;
    private static final int MAX_NOTIFICATION_INBOX_BODY = 240;
    private static final int MAX_NOTIFICATION_INBOX_REF = 180;
    private static final int MAX_NOTIFICATION_INBOX_URL = 1024;
    private static final long NOTIFICATION_INBOX_DUPLICATE_WINDOW_MS = 2500L;
    private static final Set<String> PROFILE_AVATAR_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp", "gif");

    private static final List<String> PROFILE_FIELDS = List.of(
            "theme", "opacity", "fontSize", "fontFamily", "textColor", "uiTextColor",
            "textShadowMode", "textShadowCustom", "backgroundColor", "inputBackgroundColor", "language"
    );
    private static final Set<String> IMPORT_FIELDS = Set.of(
            "format", "formatVersion", "name", "theme", "opacity", "fontSize", "fontFamily",
            "textColor", "uiTextColor", "textShadowMode", "textShadowCustom", "backgroundColor",
            "inputBackgroundColor", "language"
    );
    private static final Pattern HEX = Pattern.compile("^#[0-9a-fA-F]{6}$");
    private static final Pattern CONTROL = Pattern.compile("[\\x00-\\x1f\\x7f]");
    private static final Pattern UNSAFE_FONT = Pattern.compile("(?i)(?:url\\s*\\(|var\\s*\\(|expression\\s*\\(|@import|[{};<>\\\\])");
    private static final Pattern SAFE_SHADOW = Pattern.compile("^[#a-zA-Z0-9(),.%\\s+\\-]*$");

    private final Path root;
    private final CoreLogger logger;

    public UserPreferenceStore(Path dataDirectory, CoreLogger logger) {
        this.root = dataDirectory.resolve("user-preferences");
        this.logger = logger;
    }

    public synchronized List<Map<String,Object>> listProfiles(Account account, int maxProfiles) {
        Properties p = load(account);
        ArrayList<Map<String,Object>> out = new ArrayList<>();
        for (String id : profileIds(p)) {
            Map<String,Object> profile = profileFromProperties(p, id);
            if (!profile.isEmpty()) out.add(profile);
            if (maxProfiles > 0 && out.size() >= maxProfiles) break;
        }
        return out;
    }

    public synchronized Map<String,Object> getProfile(Account account, String id) {
        String safeId = normalizeProfileId(id);
        if (safeId.isBlank()) return Map.of();
        return profileFromProperties(load(account), safeId);
    }

    public synchronized SaveResult saveProfile(Account account, String id, String name,
                                                Map<String,String> raw, int maxProfiles) {
        if (maxProfiles <= 0) return SaveResult.error("profiles_disabled");
        String profileName;
        Map<String,Object> data;
        try {
            profileName = validateProfileName(name);
            data = validateProfileData(raw);
        } catch (IllegalArgumentException ex) {
            return SaveResult.error(ex.getMessage());
        }
        Properties p = load(account);
        ArrayList<String> ids = profileIds(p);
        String safeId = normalizeProfileId(id);
        boolean existing = !safeId.isBlank() && ids.contains(safeId);
        if (!existing) {
            if (ids.size() >= maxProfiles) return SaveResult.error("profile_limit");
            safeId = UUID.randomUUID().toString();
            ids.add(0, safeId);
        } else {
            ids.remove(safeId);
            ids.add(0, safeId);
        }
        String base = "profile." + safeId + ".";
        clearPrefix(p, base);
        p.setProperty(base + "name", profileName);
        p.setProperty(base + "savedAt", Long.toString(System.currentTimeMillis()));
        for (String field : PROFILE_FIELDS) p.setProperty(base + field, encodeValue(data.get(field)));
        p.setProperty("profile.ids", String.join(",", ids));
        if (!save(account, p)) return SaveResult.error("profile_save_failed");
        return new SaveResult(true, "", profileFromProperties(p, safeId));
    }

    public synchronized boolean deleteProfile(Account account, String id) {
        String safeId = normalizeProfileId(id);
        if (safeId.isBlank()) return false;
        Properties p = load(account);
        ArrayList<String> ids = profileIds(p);
        if (!ids.remove(safeId)) return false;
        clearPrefix(p, "profile." + safeId + ".");
        p.setProperty("profile.ids", String.join(",", ids));
        return save(account, p);
    }

    public synchronized ExportResult exportProfile(Account account, String id) {
        Map<String,Object> profile = getProfile(account, id);
        if (profile.isEmpty()) return ExportResult.error("profile_not_found");
        LinkedHashMap<String,Object> data = new LinkedHashMap<>();
        data.put("format", "KWC-user-profile");
        data.put("formatVersion", PROFILE_FORMAT_VERSION);
        data.put("name", profile.get("name"));
        for (String field : PROFILE_FIELDS) data.put(field, profile.get(field));
        return new ExportResult(true, "", JsonUtil.obj(data));
    }

    public synchronized SaveResult importProfile(Account account, String json, int maxProfiles) {
        if (maxProfiles <= 0) return SaveResult.error("profiles_disabled");
        if (json == null || json.getBytes(StandardCharsets.UTF_8).length > MAX_IMPORT_BYTES) {
            return SaveResult.error("profile_import_too_large");
        }
        final Map<String,Object> parsed;
        try {
            parsed = StrictFlatJson.parse(json);
        } catch (IllegalArgumentException ex) {
            return SaveResult.error(ex.getMessage());
        }
        if (!IMPORT_FIELDS.containsAll(parsed.keySet()) || parsed.keySet().stream().anyMatch(k -> !IMPORT_FIELDS.contains(k))) {
            return SaveResult.error("profile_import_unknown_field");
        }
        if (!"KWC-user-profile".equals(parsed.get("format"))) return SaveResult.error("profile_import_format");
        Object version = parsed.get("formatVersion");
        if (!(version instanceof Number) || ((Number)version).intValue() != PROFILE_FORMAT_VERSION) {
            return SaveResult.error("profile_import_version");
        }
        if (!(parsed.get("name") instanceof String)) return SaveResult.error("profile_import_type");
        LinkedHashMap<String,String> raw = new LinkedHashMap<>();
        for (String field : PROFILE_FIELDS) {
            Object value = parsed.get(field);
            if (value == null) {
                raw.put(field, "");
                continue;
            }
            // Keep the import format strict: visual text fields must remain JSON
            // strings, while the two numeric fields must remain JSON numbers.
            // Do not coerce booleans/objects into strings such as "true".
            if ("opacity".equals(field) || "fontSize".equals(field)) {
                if (!(value instanceof Number)) return SaveResult.error("profile_import_type");
            } else if (!(value instanceof String)) {
                return SaveResult.error("profile_import_type");
            }
            raw.put(field, String.valueOf(value));
        }
        return saveProfile(account, "", String.valueOf(parsed.get("name")), raw, maxProfiles);
    }

    public synchronized List<String> emojiFavorites(Account account, int maxFavorites) {
        int limit = Math.max(0, maxFavorites);
        String raw = load(account).getProperty("emoji.favorite.ids", "");
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        ArrayList<String> out = new ArrayList<>();
        for (String item : raw.split("\n")) {
            String id = normalizeEmojiFavoriteId(item);
            if (id.isBlank() || !seen.add(id)) continue;
            out.add(id);
            if (limit > 0 && out.size() >= limit) break;
        }
        return List.copyOf(out);
    }

    public synchronized SaveResult saveEmojiFavorite(Account account, String emojiId, boolean active, int maxFavorites) {
        int limit = Math.max(0, maxFavorites);
        String id = normalizeEmojiFavoriteId(emojiId);
        if (id.isBlank()) return SaveResult.error("invalid_emoji");
        Properties p = load(account);
        ArrayList<String> ids = new ArrayList<>(emojiFavorites(account, 0));
        boolean existed = ids.removeIf(v -> id.equals(v));
        if (active) {
            if (limit > 0 && !existed && ids.size() >= limit) return SaveResult.error("favorite_limit_reached");
            ids.add(0, id);
        }
        p.setProperty("emoji.favorite.ids", String.join("\n", ids));
        if (!save(account, p)) return SaveResult.error("favorite_save_failed");
        LinkedHashMap<String,Object> value = new LinkedHashMap<>();
        value.put("favorites", List.copyOf(ids));
        value.put("maxPerAccount", limit);
        return new SaveResult(true, "", value);
    }

    private String normalizeEmojiFavoriteId(String raw) {
        String id = clean(raw, 240);
        if (id.isBlank() || id.contains("..") || id.indexOf('\n') >= 0 || id.indexOf('\r') >= 0) return "";
        return id;
    }

    // 계정의 수동 표시 상태(online/busy/offline)를 저장한다. 실제 Game/Web 접속 여부는 런타임 상태이고, offline은 다른 사용자에게 두 접속 상태를 숨기는 privacy 모드다.
    // Stores the account's manual visible status (online/busy/offline). Actual Game/Web connectivity remains runtime state, while offline masks both connection states from other viewers.
    public synchronized Map<String,Object> presencePreferences(Account account) {
        Properties p = load(account);
        String status = normalizePresenceStatus(p.getProperty("presence.status", "online"));
        if (status.isBlank()) status = "online";
        LinkedHashMap<String,Object> out = new LinkedHashMap<>();
        out.put("status", status);
        return out;
    }

    public synchronized SaveResult savePresencePreferences(Account account, Map<String,String> raw) {
        Properties p = load(account);
        try {
            String status = normalizePresenceStatus(raw.get("status"));
            if (status.isBlank()) return SaveResult.error("invalid_presence_status");
            p.setProperty("presence.status", status);
        } catch (IllegalArgumentException ex) {
            return SaveResult.error(ex.getMessage());
        }
        if (!save(account, p)) return SaveResult.error("presence_preferences_save_failed");
        return new SaveResult(true, "", presencePreferences(account));
    }

    private String normalizePresenceStatus(String raw) {
        String status = String.valueOf(raw == null ? "" : raw).trim().toLowerCase(java.util.Locale.ROOT);
        if ("online".equals(status) || "busy".equals(status) || "offline".equals(status)) return status;
        return "";
    }

    // 프로필 카드에 표시할 공개 정보만 별도 preference로 저장한다. 비밀번호/세션/알림 설정 같은 비공개 값은 절대 이 결과에 섞지 않는다.
    // Stores only public profile-card fields. Private account/session/notification preferences must never be exposed through this result.
    public synchronized Map<String,Object> profileCardPreferences(Account account) {
        Properties p = load(account);
        String about = normalizeProfileAbout(p.getProperty("profile.card.about", ""));
        String avatarMode = normalizeProfileAvatarMode(p.getProperty("profile.card.avatarMode", "minecraft"));
        String avatarExt = normalizeProfileAvatarExtension(p.getProperty("profile.card.avatarExt", ""));
        long avatarRevision = parseLong(p.getProperty("profile.card.avatarRevision", "0"), 0L);
        if (avatarMode.isBlank() || "none".equals(avatarMode)) avatarMode = "minecraft";
        if ("custom".equals(avatarMode) && avatarExt.isBlank()) avatarMode = "minecraft";
        LinkedHashMap<String,Object> out = new LinkedHashMap<>();
        out.put("about", about);
        out.put("avatarMode", avatarMode);
        out.put("avatarExtension", avatarExt);
        out.put("avatarRevision", avatarRevision);
        return out;
    }

    public synchronized SaveResult saveProfileCardPreferences(Account account, Map<String,String> raw) {
        Properties p = load(account);
        try {
            if (raw.containsKey("about")) p.setProperty("profile.card.about", normalizeProfileAbout(raw.get("about")));
            if (raw.containsKey("avatarMode")) {
                String mode = normalizeProfileAvatarMode(raw.get("avatarMode"));
                if (mode.isBlank()) return SaveResult.error("invalid_profile_avatar_mode");
                if ("none".equals(mode)) mode = "minecraft";
                if ("custom".equals(mode) && normalizeProfileAvatarExtension(p.getProperty("profile.card.avatarExt", "")).isBlank()) {
                    mode = "minecraft";
                }
                p.setProperty("profile.card.avatarMode", mode);
            }
        } catch (IllegalArgumentException ex) {
            return SaveResult.error(ex.getMessage());
        }
        if (!save(account, p)) return SaveResult.error("profile_card_save_failed");
        return new SaveResult(true, "", profileCardPreferences(account));
    }

    public synchronized SaveResult saveProfileAvatar(Account account, String extension, byte[] data) {
        String ext = normalizeProfileAvatarExtension(extension);
        if (ext.isBlank() || data == null || data.length == 0) return SaveResult.error("invalid_profile_avatar");
        try {
            Files.createDirectories(profileAssetRoot());
            String stem = profileAssetStem(account);
            for (String oldExt : PROFILE_AVATAR_EXTENSIONS) Files.deleteIfExists(profileAssetRoot().resolve(stem + "." + oldExt));
            Path target = profileAssetRoot().resolve(stem + "." + ext);
            Path tmp = target.resolveSibling(target.getFileName() + ".tmp");
            Files.write(tmp, data, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING, StandardOpenOption.WRITE);
            try { Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE); }
            catch (IOException atomicUnsupported) { Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING); }
            Properties p = load(account);
            p.setProperty("profile.card.avatarExt", ext);
            p.setProperty("profile.card.avatarMode", "custom");
            p.setProperty("profile.card.avatarRevision", Long.toString(System.currentTimeMillis()));
            if (!save(account, p)) return SaveResult.error("profile_avatar_save_failed");
            return new SaveResult(true, "", profileCardPreferences(account));
        } catch (IOException ex) {
            if (logger != null) logger.warn("Failed to save profile avatar: " + ex.getMessage());
            return SaveResult.error("profile_avatar_save_failed");
        }
    }

    public synchronized boolean deleteProfileAvatar(Account account) {
        boolean deleted = false;
        try {
            String stem = profileAssetStem(account);
            for (String ext : PROFILE_AVATAR_EXTENSIONS) deleted |= Files.deleteIfExists(profileAssetRoot().resolve(stem + "." + ext));
        } catch (IOException ex) {
            if (logger != null) logger.warn("Failed to delete profile avatar: " + ex.getMessage());
        }
        Properties p = load(account);
        p.remove("profile.card.avatarExt");
        if ("custom".equals(normalizeProfileAvatarMode(p.getProperty("profile.card.avatarMode", "minecraft")))) p.setProperty("profile.card.avatarMode", "minecraft");
        p.setProperty("profile.card.avatarRevision", Long.toString(System.currentTimeMillis()));
        save(account, p);
        return deleted;
    }

    public synchronized Path profileAvatarFile(Account account) {
        Map<String,Object> card = profileCardPreferences(account);
        String ext = normalizeProfileAvatarExtension(String.valueOf(card.getOrDefault("avatarExtension", "")));
        if (ext.isBlank()) return null;
        Path file = profileAssetRoot().resolve(profileAssetStem(account) + "." + ext);
        return Files.isRegularFile(file) ? file : null;
    }

    private Path profileAssetRoot() { return root.resolve("profile-assets"); }

    private String profileAssetStem(Account account) {
        String identity = account == null ? "unknown" : (account.uuid != null && !account.uuid.isBlank() ? account.uuid : account.id);
        if (identity == null || identity.isBlank()) identity = account == null ? "unknown" : account.safeUsername();
        return sha256(identity.toLowerCase(Locale.ROOT));
    }

    private String normalizeProfileAbout(String raw) {
        String value = String.valueOf(raw == null ? "" : raw).replace("\r\n", "\n").replace('\r', '\n');
        StringBuilder out = new StringBuilder(Math.min(value.length(), MAX_PROFILE_ABOUT));
        for (int i = 0; i < value.length() && out.length() < MAX_PROFILE_ABOUT; i++) {
            char c = value.charAt(i);
            if (c == '\n' || c == '\t' || (c >= 0x20 && c != 0x7f)) out.append(c);
        }
        return out.toString().trim();
    }

    private String normalizeProfileAvatarMode(String raw) {
        String value = String.valueOf(raw == null ? "" : raw).trim().toLowerCase(Locale.ROOT);
        return PROFILE_AVATAR_MODES.contains(value) ? value : "";
    }

    private String normalizeProfileAvatarExtension(String raw) {
        String value = String.valueOf(raw == null ? "" : raw).trim().toLowerCase(Locale.ROOT);
        if ("jpeg".equals(value)) value = "jpg";
        return PROFILE_AVATAR_EXTENSIONS.contains(value) ? value : "";
    }

    // 개인 사용자 차단은 계정별 preference다. 서버 moderation 제재와 달리 차단한 사용자 자신의 화면/DM 수신에만 영향을 준다.
    // Personal user blocks are account preferences. Unlike server moderation restrictions, they affect only the blocker's view and DM receipt.
    public synchronized List<String> blockedUsers(Account account) {
        Properties p = load(account);
        ArrayList<String> out = new ArrayList<>();
        String raw = p.getProperty("privacy.blockedUsers", "");
        for (String part : raw.split(",")) {
            String id = normalizeBlockedUserId(part);
            if (!id.isBlank() && !out.contains(id)) out.add(id);
            if (out.size() >= MAX_BLOCKED_USERS) break;
        }
        // 5.3.2/early 5.3.3 stored Relay users as remote~server~uuid. Personal blocking
        // is account-wide, so collapse those legacy server-scoped entries to the real UUID
        // and persist the deduplicated form opportunistically. RemotePlayerRef remains
        // server-scoped everywhere else (DM/group routing, profiles, Relay presence).
        String canonical = String.join(",", out);
        if (!canonical.equals(raw)) {
            p.setProperty("privacy.blockedUsers", canonical);
            save(account, p);
        }
        return out;
    }

    public synchronized boolean isUserBlocked(Account account, String targetUuid) {
        String id = normalizeBlockedUserId(targetUuid);
        return !id.isBlank() && blockedUsers(account).contains(id);
    }

    public synchronized SaveResult setUserBlocked(Account account, String targetUuid, boolean blocked) {
        String id = normalizeBlockedUserId(targetUuid);
        if (id.isBlank()) return SaveResult.error("invalid_block_target");
        String self = normalizeBlockedUserId(account == null ? "" : account.uuid);
        if (!self.isBlank() && self.equals(id)) return SaveResult.error("cannot_block_self");
        Properties p = load(account);
        LinkedHashSet<String> ids = new LinkedHashSet<>(blockedUsers(account));
        if (blocked) {
            if (ids.size() >= MAX_BLOCKED_USERS && !ids.contains(id)) return SaveResult.error("blocked_user_limit");
            ids.add(id);
        } else ids.remove(id);
        p.setProperty("privacy.blockedUsers", String.join(",", ids));
        if (!save(account, p)) return SaveResult.error("blocked_users_save_failed");
        return new SaveResult(true, "", Map.of("blockedUsers", new ArrayList<>(ids)));
    }

    private String normalizeBlockedUserId(String raw) {
        String cleaned = String.valueOf(raw == null ? "" : raw).trim().toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9._~:-]", "");
        RemotePlayerRef remote = RemotePlayerRef.parse(cleaned);
        if (remote != null) return RemotePlayerRef.normalizePlayerUuid(remote.playerUuid);
        return RemotePlayerRef.normalizePlayerUuid(cleaned);
    }

    public synchronized Map<String,Object> typingPreferences(Account account) {
        Properties p = load(account);
        return Map.of("displayEnabled", bool(p, "typing.displayEnabled", true));
    }

    public synchronized SaveResult saveTypingPreferences(Account account, Map<String,String> raw) {
        Properties p = load(account);
        try {
            if (raw.containsKey("displayEnabled")) {
                p.setProperty("typing.displayEnabled", Boolean.toString(parseBoolean(raw.get("displayEnabled"))));
            }
        } catch (IllegalArgumentException ex) {
            return SaveResult.error(ex.getMessage());
        }
        if (!save(account, p)) return SaveResult.error("typing_preferences_save_failed");
        return new SaveResult(true, "", typingPreferences(account));
    }

    public synchronized Map<String,Object> notificationPreferences(Account account, ConfigValues c) {
        Properties p = load(account);
        LinkedHashMap<String,Object> out = new LinkedHashMap<>();
        out.put("configured", Boolean.parseBoolean(p.getProperty("notify.configured", "false")));
        out.put("normalChat", bool(p, "notify.normalChat", c == null || c.browserNotificationsNotifyNormalChat));
        out.put("normalChatIdleMinutes", intChoice(p.getProperty("notify.normalChatIdleMinutes", "30"), 30, 15, 30, 60, 120));
        out.put("dm", bool(p, "notify.dm", c == null || c.browserNotificationsNotifyDm));
        out.put("groupChat", bool(p, "notify.groupChat", c == null || c.browserNotificationsNotifyGroupChat));
        out.put("mentions", bool(p, "notify.mentions", c == null || c.browserNotificationsNotifyMentions));
        boolean replies = bool(p, "notify.replies", c == null || c.browserNotificationsNotifyReplies);
        out.put("replies", replies);
        out.put("reactions", bool(p, "notify.reactions", replies && (c == null || c.browserNotificationsNotifyReactions)));
        String systemMode = p.getProperty("notify.systemMode", c == null || c.browserNotificationsNotifySystem ? "all" : "off");
        if (!Set.of("all", "join-leave", "off").contains(systemMode)) systemMode = "all";
        out.put("systemMode", systemMode);
        out.put("system", !"off".equals(systemMode));
        out.put("keywords", bool(p, "notify.keywords", c == null || c.browserNotificationsNotifyKeywords));
        out.put("removeReadInboxItems", bool(p, "notify.removeReadInboxItems", true));
        out.put("keywordText", normalizeKeywordText(p.getProperty("notify.keywordText", "")));
        return out;
    }

    // 허용된 notification category만 계정 properties에 저장하고 임의 field는 무시한다. UI에서 보내는 JSON을 그대로 properties key로 쓰지 않아 preference 파일 구조를 제한한다.
    // Stores only allowlisted notification categories and ignores arbitrary fields. Incoming UI JSON is not used directly as property keys, keeping the preference-file schema constrained.
    public synchronized SaveResult saveNotificationPreferences(Account account, Map<String,String> raw, ConfigValues c) {
        Properties p = load(account);
        // Removed in 5.0.0 final notification UI: keep old profile files readable but
        // drop the obsolete per-account own-message preference on the next save.
        p.remove("notify.ownMessages");
        // Message preview is built-in in 5.2.0, not a per-account preference.
        // Remove the obsolete stored value when preferences are next saved.
        p.remove("notify.preview");
        try {
            setBool(p, "notify.normalChat", raw, "normalChat", c == null || c.browserNotificationsNotifyNormalChat);
            if (raw.containsKey("normalChatIdleMinutes")) {
                int idle = intChoice(raw.get("normalChatIdleMinutes"), -1, 15, 30, 60, 120);
                if (idle < 0) throw new IllegalArgumentException("invalid_normal_chat_idle_minutes");
                p.setProperty("notify.normalChatIdleMinutes", Integer.toString(idle));
            } else if (p.getProperty("notify.normalChatIdleMinutes") == null) {
                p.setProperty("notify.normalChatIdleMinutes", "30");
            }
            setBool(p, "notify.dm", raw, "dm", c == null || c.browserNotificationsNotifyDm);
            setBool(p, "notify.groupChat", raw, "groupChat", c == null || c.browserNotificationsNotifyGroupChat);
            setBool(p, "notify.mentions", raw, "mentions", c == null || c.browserNotificationsNotifyMentions);
            setBool(p, "notify.replies", raw, "replies", c == null || c.browserNotificationsNotifyReplies);
            boolean reactionFallback = bool(p, "notify.replies", c == null || c.browserNotificationsNotifyReplies);
            setBool(p, "notify.reactions", raw, "reactions", reactionFallback && (c == null || c.browserNotificationsNotifyReactions));
            String mode = raw.getOrDefault("systemMode", p.getProperty("notify.systemMode", "all")).trim().toLowerCase(Locale.ROOT);
            if (!Set.of("all", "join-leave", "off").contains(mode)) throw new IllegalArgumentException("invalid_notification_system_mode");
            if (c != null && !c.browserNotificationsNotifySystem) mode = "off";
            p.setProperty("notify.systemMode", mode);
            setBool(p, "notify.keywords", raw, "keywords", c == null || c.browserNotificationsNotifyKeywords);
            setBool(p, "notify.removeReadInboxItems", raw, "removeReadInboxItems", true);
            if (raw.containsKey("keywordText")) p.setProperty("notify.keywordText", normalizeKeywordText(raw.get("keywordText")));
            p.setProperty("notify.configured", "true");
        } catch (IllegalArgumentException ex) {
            return SaveResult.error(ex.getMessage());
        }
        if (!save(account, p)) return SaveResult.error("notification_preferences_save_failed");
        return new SaveResult(true, "", notificationPreferences(account, c));
    }

    /**
     * Account-wide notification inbox shared by every authenticated browser for the account.
     * Browser Notification permission and Push subscriptions remain device-local; only the
     * inbox contents/read marker live here.
     */
    public synchronized Map<String,Object> notificationInbox(Account account) {
        Properties p = load(account);
        return notificationInboxFromProperties(p);
    }

    public synchronized SaveResult addNotificationInboxItem(Account account, Map<String,String> raw) {
        Properties p = load(account);
        long wallNow = System.currentTimeMillis();
        long readAt = parseLong(p.getProperty("inbox.readAt"), 0L);
        long requestedTime = parseLong(raw == null ? null : raw.get("time"), 0L);
        // A client may supply the target/event occurrence time so the inbox displays
        // when the message actually happened instead of when a reconnect/thread refresh
        // happened to discover it. Clamp future values to the server clock. If no source
        // time is supplied, keep the live-arrival path monotonic after the read marker.
        // Legacy-browser migration uses the same bounded source-time path.
        long itemTime = requestedTime > 0L
                ? Math.max(1L, Math.min(wallNow, requestedTime))
                : Math.max(wallNow, readAt + 1L);
        String type = clean(raw == null ? "" : raw.get("type"), 40);
        if (type.isBlank()) type = "notification";
        String title = clean(raw == null ? "" : raw.get("title"), MAX_NOTIFICATION_INBOX_TITLE);
        String body = clean(raw == null ? "" : raw.get("body"), MAX_NOTIFICATION_INBOX_BODY);
        String messageId = clean(raw == null ? "" : raw.get("messageId"), MAX_NOTIFICATION_INBOX_REF);
        String dmThreadId = clean(raw == null ? "" : raw.get("dmThreadId"), MAX_NOTIFICATION_INBOX_REF);
        String dmMessageId = clean(raw == null ? "" : raw.get("dmMessageId"), MAX_NOTIFICATION_INBOX_REF);
        String groupRoomId = clean(raw == null ? "" : raw.get("groupRoomId"), MAX_NOTIFICATION_INBOX_REF);
        String groupMessageId = clean(raw == null ? "" : raw.get("groupMessageId"), MAX_NOTIFICATION_INBOX_REF);
        String url = clean(raw == null ? "" : raw.get("url"), MAX_NOTIFICATION_INBOX_URL);
        String tag = clean(raw == null ? "" : raw.get("tag"), MAX_NOTIFICATION_INBOX_REF);

        String dedupeMaterial = String.join("\n", type, title, body, messageId, dmThreadId, dmMessageId, groupRoomId, groupMessageId, tag);
        String dedupeHash = sha256(dedupeMaterial);
        boolean stableTarget = !messageId.isBlank() || !dmMessageId.isBlank() || !groupMessageId.isBlank();
        ArrayList<String> ids = notificationInboxIds(p);
        for (String existingId : ids) {
            String base = "inbox." + existingId + ".";
            if (!dedupeHash.equals(p.getProperty(base + "dedupe", ""))) continue;
            long existingTime = parseLong(p.getProperty(base + "time"), 0L);
            if (stableTarget || Math.abs(itemTime - existingTime) <= NOTIFICATION_INBOX_DUPLICATE_WINDOW_MS) {
                return new SaveResult(true, "", notificationInboxFromProperties(p));
            }
        }

        String id = UUID.randomUUID().toString();
        String base = "inbox." + id + ".";
        p.setProperty(base + "time", Long.toString(itemTime));
        p.setProperty(base + "type", type);
        p.setProperty(base + "title", title);
        p.setProperty(base + "body", body);
        p.setProperty(base + "messageId", messageId);
        p.setProperty(base + "dmThreadId", dmThreadId);
        p.setProperty(base + "dmMessageId", dmMessageId);
        p.setProperty(base + "groupRoomId", groupRoomId);
        p.setProperty(base + "groupMessageId", groupMessageId);
        p.setProperty(base + "url", url);
        p.setProperty(base + "tag", tag);
        // Per-item read state is intentionally separate from inbox.readAt.
        // inbox.readAt remains the monotonic compatibility / "mark all read" marker,
        // while targeted message views may acknowledge individual notifications.
        p.setProperty(base + "read", "false");
        p.setProperty(base + "dedupe", dedupeHash);
        int insertAt = 0;
        while (insertAt < ids.size()) {
            long existingTime = parseLong(p.getProperty("inbox." + ids.get(insertAt) + ".time"), 0L);
            if (existingTime < itemTime) break;
            insertAt++;
        }
        ids.add(insertAt, id);
        while (ids.size() > MAX_NOTIFICATION_INBOX_ITEMS) {
            String removed = ids.remove(ids.size() - 1);
            clearPrefix(p, "inbox." + removed + ".");
        }
        p.setProperty("inbox.ids", String.join(",", ids));
        bumpNotificationInboxRevision(p, wallNow);
        if (!save(account, p)) return SaveResult.error("notification_inbox_save_failed");
        return new SaveResult(true, "", notificationInboxFromProperties(p));
    }

    public synchronized SaveResult mergeNotificationInboxReadAt(Account account, long requestedReadAt) {
        Properties p = load(account);
        long existing = Math.max(0L, parseLong(p.getProperty("inbox.readAt"), 0L));
        long candidate = Math.max(0L, Math.min(System.currentTimeMillis(), requestedReadAt));
        long merged = Math.max(existing, candidate);
        if (merged == existing) return new SaveResult(true, "", notificationInboxFromProperties(p));
        p.setProperty("inbox.readAt", Long.toString(merged));
        bumpNotificationInboxRevision(p, System.currentTimeMillis());
        if (!save(account, p)) return SaveResult.error("notification_inbox_save_failed");
        return new SaveResult(true, "", notificationInboxFromProperties(p));
    }

    public synchronized SaveResult markNotificationInboxItemsRead(Account account, String rawIds) {
        Properties p = load(account);
        ArrayList<String> existingIds = notificationInboxIds(p);
        if (existingIds.isEmpty()) return new SaveResult(true, "", notificationInboxFromProperties(p));

        LinkedHashSet<String> requested = new LinkedHashSet<>();
        for (String part : String.valueOf(rawIds == null ? "" : rawIds).split(",")) {
            String id = normalizeProfileId(part);
            if (!id.isBlank()) requested.add(id);
            if (requested.size() >= MAX_NOTIFICATION_INBOX_ITEMS) break;
        }
        if (requested.isEmpty()) return new SaveResult(true, "", notificationInboxFromProperties(p));

        boolean changed = false;
        for (String id : existingIds) {
            if (!requested.contains(id)) continue;
            String key = "inbox." + id + ".read";
            if ("true".equalsIgnoreCase(p.getProperty(key, "false"))) continue;
            p.setProperty(key, "true");
            changed = true;
        }
        if (!changed) return new SaveResult(true, "", notificationInboxFromProperties(p));

        long now = System.currentTimeMillis();
        bumpNotificationInboxRevision(p, now);
        if (!save(account, p)) return SaveResult.error("notification_inbox_save_failed");
        return new SaveResult(true, "", notificationInboxFromProperties(p));
    }

    public synchronized SaveResult deleteNotificationInboxItems(Account account, String rawIds) {
        Properties p = load(account);
        ArrayList<String> existingIds = notificationInboxIds(p);
        if (existingIds.isEmpty()) return new SaveResult(true, "", notificationInboxFromProperties(p));

        LinkedHashSet<String> requested = new LinkedHashSet<>();
        for (String part : String.valueOf(rawIds == null ? "" : rawIds).split(",")) {
            String id = normalizeProfileId(part);
            if (!id.isBlank()) requested.add(id);
            if (requested.size() >= MAX_NOTIFICATION_INBOX_ITEMS) break;
        }
        if (requested.isEmpty()) return new SaveResult(true, "", notificationInboxFromProperties(p));

        boolean changed = false;
        ArrayList<String> kept = new ArrayList<>();
        for (String id : existingIds) {
            if (requested.contains(id)) {
                clearPrefix(p, "inbox." + id + ".");
                changed = true;
            } else kept.add(id);
        }
        if (!changed) return new SaveResult(true, "", notificationInboxFromProperties(p));
        p.setProperty("inbox.ids", String.join(",", kept));
        long now = System.currentTimeMillis();
        bumpNotificationInboxRevision(p, now);
        if (!save(account, p)) return SaveResult.error("notification_inbox_save_failed");
        return new SaveResult(true, "", notificationInboxFromProperties(p));
    }

    /**
     * Removes canonical inbox rows that point at a message which was globally deleted.
     * Stable message targets are matched by their exact public ID, DM thread+message ID,
     * or group room+message ID. Read state does not matter: a deleted target must never
     * remain as a dead notification-inbox entry.
     */
    public synchronized PurgeResult purgeNotificationInboxTarget(Account account, String messageId,
                                                                  String dmThreadId, String dmMessageId,
                                                                  String groupRoomId, String groupMessageId) {
        String publicId = clean(messageId, MAX_NOTIFICATION_INBOX_REF);
        String dmThread = clean(dmThreadId, MAX_NOTIFICATION_INBOX_REF);
        String dmId = clean(dmMessageId, MAX_NOTIFICATION_INBOX_REF);
        String groupRoom = clean(groupRoomId, MAX_NOTIFICATION_INBOX_REF);
        String groupId = clean(groupMessageId, MAX_NOTIFICATION_INBOX_REF);
        boolean publicTarget = !publicId.isBlank();
        boolean dmTarget = !dmThread.isBlank() && !dmId.isBlank();
        boolean groupTarget = !groupRoom.isBlank() && !groupId.isBlank();
        Properties p = load(account);
        if (!publicTarget && !dmTarget && !groupTarget) {
            return new PurgeResult(true, false, notificationInboxFromProperties(p));
        }

        ArrayList<String> existingIds = notificationInboxIds(p);
        if (existingIds.isEmpty()) return new PurgeResult(true, false, notificationInboxFromProperties(p));
        boolean changed = false;
        ArrayList<String> kept = new ArrayList<>();
        for (String id : existingIds) {
            String base = "inbox." + id + ".";
            boolean match = publicTarget && publicId.equals(p.getProperty(base + "messageId", ""));
            if (!match && dmTarget) {
                match = dmThread.equals(p.getProperty(base + "dmThreadId", ""))
                        && dmId.equals(p.getProperty(base + "dmMessageId", ""));
            }
            if (!match && groupTarget) {
                match = groupRoom.equals(p.getProperty(base + "groupRoomId", ""))
                        && groupId.equals(p.getProperty(base + "groupMessageId", ""));
            }
            if (match) {
                clearPrefix(p, base);
                changed = true;
            } else {
                kept.add(id);
            }
        }
        if (!changed) return new PurgeResult(true, false, notificationInboxFromProperties(p));
        p.setProperty("inbox.ids", String.join(",", kept));
        bumpNotificationInboxRevision(p, System.currentTimeMillis());
        if (!save(account, p)) return new PurgeResult(false, false, Map.of());
        return new PurgeResult(true, true, notificationInboxFromProperties(p));
    }

    public synchronized SaveResult markNotificationInboxRead(Account account) {
        Properties p = load(account);
        long now = Math.max(System.currentTimeMillis(), latestNotificationInboxTime(p));
        p.setProperty("inbox.readAt", Long.toString(now));
        bumpNotificationInboxRevision(p, now);
        if (!save(account, p)) return SaveResult.error("notification_inbox_save_failed");
        return new SaveResult(true, "", notificationInboxFromProperties(p));
    }

    public synchronized SaveResult clearNotificationInbox(Account account) {
        Properties p = load(account);
        for (String id : notificationInboxIds(p)) clearPrefix(p, "inbox." + id + ".");
        long latest = latestNotificationInboxTime(p);
        p.setProperty("inbox.ids", "");
        long now = Math.max(System.currentTimeMillis(), latest);
        p.setProperty("inbox.readAt", Long.toString(now));
        bumpNotificationInboxRevision(p, now);
        if (!save(account, p)) return SaveResult.error("notification_inbox_save_failed");
        return new SaveResult(true, "", notificationInboxFromProperties(p));
    }

    private Map<String,Object> notificationInboxFromProperties(Properties p) {
        ArrayList<Map<String,Object>> items = new ArrayList<>();
        for (String id : notificationInboxIds(p)) {
            String base = "inbox." + id + ".";
            long time = parseLong(p.getProperty(base + "time"), 0L);
            if (time <= 0L) continue;
            LinkedHashMap<String,Object> item = new LinkedHashMap<>();
            item.put("id", id);
            item.put("time", time);
            item.put("type", p.getProperty(base + "type", "notification"));
            item.put("title", p.getProperty(base + "title", ""));
            item.put("body", p.getProperty(base + "body", ""));
            item.put("messageId", p.getProperty(base + "messageId", ""));
            item.put("dmThreadId", p.getProperty(base + "dmThreadId", ""));
            item.put("dmMessageId", p.getProperty(base + "dmMessageId", ""));
            item.put("groupRoomId", p.getProperty(base + "groupRoomId", ""));
            item.put("groupMessageId", p.getProperty(base + "groupMessageId", ""));
            item.put("url", p.getProperty(base + "url", ""));
            item.put("tag", p.getProperty(base + "tag", ""));
            long readAt = Math.max(0L, parseLong(p.getProperty("inbox.readAt"), 0L));
            boolean itemRead = "true".equalsIgnoreCase(p.getProperty(base + "read", "false")) || time <= readAt;
            item.put("read", itemRead);
            items.add(item);
            if (items.size() >= MAX_NOTIFICATION_INBOX_ITEMS) break;
        }
        LinkedHashMap<String,Object> out = new LinkedHashMap<>();
        out.put("items", items);
        out.put("readAt", Math.max(0L, parseLong(p.getProperty("inbox.readAt"), 0L)));
        out.put("revision", Math.max(0L, parseLong(p.getProperty("inbox.revision"), 0L)));
        out.put("serverTime", System.currentTimeMillis());
        return out;
    }

    private ArrayList<String> notificationInboxIds(Properties p) {
        ArrayList<String> out = new ArrayList<>();
        for (String part : p.getProperty("inbox.ids", "").split(",")) {
            String id = normalizeProfileId(part);
            if (!id.isBlank() && !out.contains(id)) out.add(id);
            if (out.size() >= MAX_NOTIFICATION_INBOX_ITEMS) break;
        }
        return out;
    }

    private long latestNotificationInboxTime(Properties p) {
        long latest = 0L;
        for (String id : notificationInboxIds(p)) {
            latest = Math.max(latest, parseLong(p.getProperty("inbox." + id + ".time"), 0L));
        }
        return latest;
    }

    private void bumpNotificationInboxRevision(Properties p, long now) {
        long previous = parseLong(p.getProperty("inbox.revision"), 0L);
        p.setProperty("inbox.revision", Long.toString(Math.max(now, previous + 1L)));
    }

    private Map<String,Object> profileFromProperties(Properties p, String id) {
        String base = "profile." + id + ".";
        String name = p.getProperty(base + "name", "").trim();
        if (name.isBlank()) return Map.of();
        LinkedHashMap<String,Object> out = new LinkedHashMap<>();
        out.put("id", id);
        out.put("name", name);
        out.put("savedAt", parseLong(p.getProperty(base + "savedAt"), 0L));
        LinkedHashMap<String,String> raw = new LinkedHashMap<>();
        for (String field : PROFILE_FIELDS) raw.put(field, p.getProperty(base + field, ""));
        try { out.putAll(validateProfileData(raw)); }
        catch (IllegalArgumentException ex) { return Map.of(); }
        return out;
    }

    private Map<String,Object> validateProfileData(Map<String,String> raw) {
        LinkedHashMap<String,Object> out = new LinkedHashMap<>();
        String theme = clean(raw.get("theme"), 32).toLowerCase(Locale.ROOT);
        if (!Set.of("", "system", "dark", "light", "high-contrast").contains(theme)) throw new IllegalArgumentException("invalid_profile_theme");
        out.put("theme", theme);
        // Numeric visual preferences are nullable. Null means "follow the current
        // server/default value" and must remain distinct from explicitly saving that
        // numeric default so profiles round-trip exactly across servers/devices.
        out.put("opacity", nullableNumber(raw.get("opacity"), 0.10, 1.0));
        out.put("fontSize", nullableNumber(raw.get("fontSize"), 8.0, 36.0));
        String font = clean(raw.get("fontFamily"), MAX_FONT_FAMILY);
        if (!font.isBlank() && UNSAFE_FONT.matcher(font).find()) throw new IllegalArgumentException("invalid_profile_font");
        out.put("fontFamily", font);
        out.put("textColor", color(raw.get("textColor")));
        out.put("uiTextColor", color(raw.get("uiTextColor")));
        String shadowMode = clean(raw.get("textShadowMode"), 16).toLowerCase(Locale.ROOT);
        // Blank is meaningful: it means no user override, so the receiving server's
        // current ui.text-shadow mode remains authoritative. Do not coerce blank to auto.
        if (!Set.of("", "none", "auto", "dark", "light", "custom").contains(shadowMode)) throw new IllegalArgumentException("invalid_profile_shadow_mode");
        out.put("textShadowMode", shadowMode);
        String shadow = clean(raw.get("textShadowCustom"), MAX_SHADOW);
        if (!shadow.isBlank() && (!SAFE_SHADOW.matcher(shadow).matches() || shadow.toLowerCase(Locale.ROOT).contains("url("))) {
            throw new IllegalArgumentException("invalid_profile_shadow");
        }
        out.put("textShadowCustom", shadow);
        out.put("backgroundColor", color(raw.get("backgroundColor")));
        out.put("inputBackgroundColor", color(raw.get("inputBackgroundColor")));
        String language = clean(raw.get("language"), 16);
        if (!Set.of("", "ko-KR", "en-US", "ja-JP", "zh-CN").contains(language)) throw new IllegalArgumentException("invalid_profile_language");
        out.put("language", language);
        return out;
    }

    private String validateProfileName(String raw) {
        String name = clean(raw, MAX_PROFILE_NAME);
        if (name.isBlank()) throw new IllegalArgumentException("profile_name_required");
        if (name.indexOf('<') >= 0 || name.indexOf('>') >= 0) throw new IllegalArgumentException("invalid_profile_name");
        return name;
    }

    private String normalizeKeywordText(String raw) {
        String text = raw == null ? "" : raw;
        if (text.length() > MAX_KEYWORD_TEXT) text = text.substring(0, MAX_KEYWORD_TEXT);
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        ArrayList<String> out = new ArrayList<>();
        for (String item : text.split("[\\r\\n,]+")) {
            String keyword = CONTROL.matcher(item).replaceAll("").trim();
            if (keyword.isBlank()) continue;
            if (keyword.indexOf('<') >= 0 || keyword.indexOf('>') >= 0) continue;
            if (keyword.length() > 80) keyword = keyword.substring(0, 80);
            String key = keyword.toLowerCase(Locale.ROOT);
            if (!seen.add(key)) continue;
            out.add(keyword);
            if (out.size() >= 40) break;
        }
        return String.join("\n", out);
    }

    private void setBool(Properties p, String prop, Map<String,String> raw, String field, boolean allowed) {
        if (!raw.containsKey(field)) return;
        boolean value = parseBoolean(raw.get(field));
        p.setProperty(prop, Boolean.toString(allowed && value));
    }

    private int intChoice(String raw, int fallback, int... allowed) {
        int value;
        try { value = Integer.parseInt(String.valueOf(raw == null ? "" : raw).trim()); }
        catch (Exception ignored) { return fallback; }
        for (int candidate : allowed) if (value == candidate) return value;
        return fallback;
    }

    private boolean bool(Properties p, String key, boolean fallback) {
        String v = p.getProperty(key);
        return v == null ? fallback : Boolean.parseBoolean(v);
    }

    private boolean parseBoolean(String raw) {
        String v = String.valueOf(raw == null ? "" : raw).trim().toLowerCase(Locale.ROOT);
        if (Set.of("true", "1", "yes", "on").contains(v)) return true;
        if (Set.of("false", "0", "no", "off", "").contains(v)) return false;
        throw new IllegalArgumentException("invalid_boolean");
    }

    private Double nullableNumber(String raw, double min, double max) {
        if (raw == null || raw.isBlank() || "null".equalsIgnoreCase(raw)) return null;
        final double v;
        try { v = Double.parseDouble(raw.trim()); }
        catch (NumberFormatException ex) { throw new IllegalArgumentException("invalid_profile_number"); }
        if (!Double.isFinite(v) || v < min || v > max) throw new IllegalArgumentException("invalid_profile_number");
        return v;
    }

    private String color(String raw) {
        String c = clean(raw, 16);
        if (c.isBlank()) return "";
        if (c.matches("^#[0-9a-fA-F]{3}$")) {
            char a = c.charAt(1), b = c.charAt(2), d = c.charAt(3);
            c = "#" + a + a + b + b + d + d;
        }
        if (!HEX.matcher(c).matches()) throw new IllegalArgumentException("invalid_profile_color");
        return c.toLowerCase(Locale.ROOT);
    }

    private String clean(String raw, int max) {
        String s = CONTROL.matcher(String.valueOf(raw == null ? "" : raw)).replaceAll("").trim();
        return s.length() > max ? s.substring(0, max) : s;
    }

    private String normalizeProfileId(String id) {
        String s = String.valueOf(id == null ? "" : id).trim().toLowerCase(Locale.ROOT);
        return s.matches("[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}") ? s : "";
    }

    private ArrayList<String> profileIds(Properties p) {
        ArrayList<String> out = new ArrayList<>();
        for (String id : p.getProperty("profile.ids", "").split(",")) {
            String safe = normalizeProfileId(id);
            if (!safe.isBlank() && !out.contains(safe)) out.add(safe);
        }
        return out;
    }

    private void clearPrefix(Properties p, String prefix) {
        ArrayList<String> keys = new ArrayList<>(p.stringPropertyNames());
        for (String key : keys) if (key.startsWith(prefix)) p.remove(key);
    }

    private String encodeValue(Object value) {
        if (value == null) return "";
        if (value instanceof Double d) {
            if (d == Math.rint(d)) return Long.toString((long)d.doubleValue());
        }
        return String.valueOf(value);
    }

    private Properties load(Account account) {
        Properties p = new Properties();
        Path file = fileFor(account);
        if (!Files.isRegularFile(file)) return p;
        try (Reader r = Files.newBufferedReader(file, StandardCharsets.UTF_8)) { p.load(r); }
        catch (Exception ex) { if (logger != null) logger.warn("Failed to read user preferences: " + ex.getMessage()); }
        return p;
    }

    private boolean save(Account account, Properties p) {
        try {
            Files.createDirectories(root);
            Path file = fileFor(account);
            Path tmp = file.resolveSibling(file.getFileName() + ".tmp");
            try (Writer w = Files.newBufferedWriter(tmp, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING, StandardOpenOption.WRITE)) {
                p.store(w, "KOKOTO WebChat per-account preferences");
            }
            try { Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE); }
            catch (IOException atomicUnsupported) { Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING); }
            return true;
        } catch (Exception ex) {
            if (logger != null) logger.warn("Failed to save user preferences: " + ex.getMessage());
            return false;
        }
    }

    private Path fileFor(Account account) {
        String identity = account == null ? "unknown" : (account.uuid != null && !account.uuid.isBlank() ? account.uuid : account.id);
        if (identity == null || identity.isBlank()) identity = account == null ? "unknown" : account.safeUsername();
        return root.resolve(sha256(identity.toLowerCase(Locale.ROOT)) + ".properties");
    }

    private String sha256(String value) {
        try {
            byte[] bytes = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(64);
            for (byte b : bytes) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception ex) { throw new IllegalStateException(ex); }
    }

    private long parseLong(String value, long fallback) {
        try { return Long.parseLong(String.valueOf(value)); } catch (Exception ex) { return fallback; }
    }

    public record PurgeResult(boolean ok, boolean changed, Map<String,Object> inbox) {}
    public record SaveResult(boolean ok, String error, Map<String,Object> value) {
        public static SaveResult error(String error) { return new SaveResult(false, error, Map.of()); }
    }
    public record ExportResult(boolean ok, String error, String json) {
        public static ExportResult error(String error) { return new ExportResult(false, error, ""); }
    }

    /** Strict flat JSON parser used only for imported user-profile files. */
    private static final class StrictFlatJson {
        static Map<String,Object> parse(String json) {
            if (json == null) throw new IllegalArgumentException("profile_import_invalid_json");
            Parser p = new Parser(json);
            LinkedHashMap<String,Object> out = p.object();
            p.ws();
            if (!p.end()) throw new IllegalArgumentException("profile_import_invalid_json");
            return out;
        }
        private static final class Parser {
            final String s; int i;
            Parser(String s) { this.s=s; }
            boolean end(){return i>=s.length();}
            char ch(){return end()?0:s.charAt(i);}
            void ws(){while(!end()&&Character.isWhitespace(ch()))i++;}
            LinkedHashMap<String,Object> object(){
                ws(); if(ch()!='{') fail(); i++;
                LinkedHashMap<String,Object> m=new LinkedHashMap<>(); ws();
                if(ch()=='}'){i++;return m;}
                while(true){
                    ws(); String k=string(); if(m.containsKey(k)) throw new IllegalArgumentException("profile_import_duplicate_field");
                    ws(); if(ch()!=':') fail(); i++; ws();
                    Object v=value(); m.put(k,v); ws();
                    if(ch()=='}'){i++;return m;}
                    if(ch()!=',') fail(); i++;
                }
            }
            Object value(){
                ws(); char c=ch();
                if(c=='"') return string();
                if(c=='{'||c=='[') throw new IllegalArgumentException("profile_import_nested_value");
                if(s.startsWith("true",i)){i+=4;return Boolean.TRUE;}
                if(s.startsWith("false",i)){i+=5;return Boolean.FALSE;}
                if(s.startsWith("null",i)){i+=4;return null;}
                int st=i; if(c=='-')i++;
                boolean digit=false; while(Character.isDigit(ch())){digit=true;i++;}
                if(ch()=='.'){i++;while(Character.isDigit(ch())){digit=true;i++;}}
                if(ch()=='e'||ch()=='E'){i++;if(ch()=='+'||ch()=='-')i++;boolean exp=false;while(Character.isDigit(ch())){exp=true;i++;}if(!exp)fail();}
                if(!digit) fail();
                try{return Double.valueOf(s.substring(st,i));}catch(Exception ex){fail();return null;}
            }
            String string(){
                if(ch()!='"') fail(); i++; StringBuilder b=new StringBuilder();
                while(!end()){
                    char c=s.charAt(i++); if(c=='"') return b.toString();
                    if(c<' ') fail();
                    if(c!='\\'){b.append(c);continue;}
                    if(end())fail(); char e=s.charAt(i++);
                    switch(e){case '"'->b.append('"');case '\\'->b.append('\\');case '/'->b.append('/');case 'b'->b.append('\b');case 'f'->b.append('\f');case 'n'->b.append('\n');case 'r'->b.append('\r');case 't'->b.append('\t');case 'u'->{if(i+4>s.length())fail();String h=s.substring(i,i+4);i+=4;try{b.append((char)Integer.parseInt(h,16));}catch(Exception x){fail();}}default->fail();}
                } fail(); return "";
            }
            void fail(){throw new IllegalArgumentException("profile_import_invalid_json");}
        }
    }
}
