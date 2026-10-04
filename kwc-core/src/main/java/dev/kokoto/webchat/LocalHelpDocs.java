package dev.kokoto.webchat;

/* KWC 파일 안내 / KWC file guide
 * LocalHelpDocs는 인터넷 연결 없이 읽는 내장 도움말과 서버 관리자가 설치한 사용자 번역 도움말을 해석하는 loader-neutral 계층이다.
 * LocalHelpDocs is the loader-neutral resolver for bundled offline Help and administrator-installed custom documentation translations.
 * 사용자 입력 locale/page를 경로로 직접 이어 붙이지 말고 canonical page 목록과 즉시 하위 locale 디렉터리 검사만 사용해 path traversal/symlink 우회를 막는다.
 * Never concatenate user locale/page input directly into paths; use the canonical page list and immediate locale-directory checks to prevent traversal/symlink escapes.
 */

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/** Offline/local documentation resolver shared by every KWC loader. */
public final class LocalHelpDocs {
    public static final List<String> PAGES = List.of(
            "README.md",
            "01-installation.md", "02-public-chat.md", "03-direct-messages.md", "04-group-chat.md",
            "05-notifications.md", "06-search-replies-pins.md", "07-profiles-presence-blocking.md",
            "08-reactions-emojis.md", "09-file-uploads.md", "10-events.md", "11-moderation-permissions.md",
            "12-standalone-adapters.md", "13-relay-multi-server.md", "14-https-hosting.md",
            "15-upgrades-migration.md", "16-troubleshooting.md", "17-reference.md"
    );
    private static final Map<String,String> OFFICIAL = Map.of(
            "en", "en",
            "ko", "ko",
            "ja", "ja",
            "zh", "zh-CN"
    );
    private static final Pattern SAFE_LOCALE = Pattern.compile("(?i)[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}");
    private static final String RESOURCE_ROOT = "help-docs/";

    private LocalHelpDocs() {}

    @FunctionalInterface
    public interface ResourceOpener {
        InputStream open(String name) throws IOException;
    }

    public record Resolved(String requestedLocale, String effectiveLocale, String page,
                           String markdown, boolean custom, boolean englishFallback) {}

    /** Refreshes the English translation template while preserving every administrator translation directory. */
    public static void installTranslationTemplate(Path dataDirectory, ResourceOpener resources, CoreLogger logger) {
        Objects.requireNonNull(dataDirectory, "dataDirectory");
        Objects.requireNonNull(resources, "resources");
        Path docsRoot = dataDirectory.resolve("docs");
        Path template = docsRoot.resolve("_template").resolve("en");
        try {
            Files.createDirectories(template);
            for (String page : PAGES) {
                copyBundled(resources, RESOURCE_ROOT + "en/" + page, template.resolve(page));
            }
            Files.createDirectories(docsRoot);
            copyBundled(resources, RESOURCE_ROOT + "TRANSLATING.md", docsRoot.resolve("TRANSLATING.md"));
        } catch (Exception ex) {
            if (logger != null) logger.warn("Offline Help translation template could not be refreshed: " + ex.getMessage());
        }
    }

    public static Resolved resolve(Path dataDirectory, ResourceOpener resources, String locale, String page) throws IOException {
        Objects.requireNonNull(dataDirectory, "dataDirectory");
        Objects.requireNonNull(resources, "resources");
        String requested = normalizeRequestedLocale(locale);
        String canonicalPage = canonicalPage(page);

        Path customDir = customLocaleDirectory(dataDirectory.resolve("docs"), requested);
        if (customDir == null) {
            String base = baseLanguage(requested);
            if (!base.equalsIgnoreCase(requested)) customDir = customLocaleDirectory(dataDirectory.resolve("docs"), base);
        }
        if (customDir != null) {
            String text = readCustomPage(customDir, canonicalPage);
            if (text != null) return new Resolved(requested, customDir.getFileName().toString(), canonicalPage, text, true, false);
        }

        String official = officialLocale(requested);
        if (official != null) {
            String text = readBundled(resources, RESOURCE_ROOT + official + "/" + canonicalPage);
            if (text != null) return new Resolved(requested, official, canonicalPage, text, false, false);
        }

        String english = readBundled(resources, RESOURCE_ROOT + "en/" + canonicalPage);
        if (english == null) throw new IOException("Missing bundled English Help resource: " + canonicalPage);
        return new Resolved(requested, "en", canonicalPage, english, false, !"en".equalsIgnoreCase(requested));
    }

    public static String normalizeRequestedLocale(String value) {
        String raw = String.valueOf(value == null ? "" : value).trim().replace('_', '-');
        if (raw.isBlank()) return "en";
        if (!SAFE_LOCALE.matcher(raw).matches()) return "en";
        String[] parts = raw.split("-");
        StringBuilder out = new StringBuilder(parts[0].toLowerCase(Locale.ROOT));
        for (int i = 1; i < parts.length; i++) {
            String part = parts[i];
            if (part.length() == 2 && part.chars().allMatch(Character::isLetter)) out.append('-').append(part.toUpperCase(Locale.ROOT));
            else out.append('-').append(part.toLowerCase(Locale.ROOT));
        }
        return out.toString();
    }

    public static String canonicalPage(String value) {
        String raw = String.valueOf(value == null ? "" : value).trim();
        return PAGES.contains(raw) ? raw : "README.md";
    }

    public static String officialLocale(String locale) {
        String requested = normalizeRequestedLocale(locale);
        String base = baseLanguage(requested);
        return OFFICIAL.get(base.toLowerCase(Locale.ROOT));
    }

    private static String baseLanguage(String locale) {
        int dash = locale.indexOf('-');
        return dash < 0 ? locale : locale.substring(0, dash);
    }

    private static Path customLocaleDirectory(Path docsRoot, String requested) throws IOException {
        if (!Files.isDirectory(docsRoot) || Files.isSymbolicLink(docsRoot)) return null;
        try (var entries = Files.list(docsRoot)) {
            return entries.filter(Files::isDirectory)
                    .filter(p -> !Files.isSymbolicLink(p))
                    .filter(p -> !p.getFileName().toString().startsWith("_"))
                    .filter(p -> p.getFileName().toString().equalsIgnoreCase(requested))
                    .findFirst().orElse(null);
        }
    }

    private static String readCustomPage(Path customDir, String page) throws IOException {
        Path file = customDir.resolve(page).normalize();
        if (!file.getParent().equals(customDir.normalize())) return null;
        if (!Files.isRegularFile(file) || Files.isSymbolicLink(file)) return null;
        long size = Files.size(file);
        if (size < 0 || size > 2L * 1024L * 1024L) return null;
        return Files.readString(file, StandardCharsets.UTF_8);
    }

    private static String readBundled(ResourceOpener resources, String name) throws IOException {
        try (InputStream in = resources.open(name)) {
            if (in == null) return null;
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static void copyBundled(ResourceOpener resources, String name, Path target) throws IOException {
        try (InputStream in = resources.open(name)) {
            if (in == null) throw new IOException("Missing bundled resource: " + name);
            Files.createDirectories(target.getParent());
            Path tmp = target.resolveSibling(target.getFileName().toString() + ".tmp");
            Files.copy(in, tmp, StandardCopyOption.REPLACE_EXISTING);
            try {
                Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (IOException atomicMoveFailure) {
                Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING);
            }
        }
    }
}
