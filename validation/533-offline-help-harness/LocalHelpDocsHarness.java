package dev.kokoto.webchat;

/* KWC 파일 안내 / KWC file guide
 * 5.3.3 로컬 Help의 공식 문서 fallback, 사용자 번역 우선순위, 템플릿 설치 및 경로 안전성을 검증한다.
 * Regression harness for 5.3.3 offline Help fallback, custom-translation precedence, template installation, and path safety.
 * 실제 classpath 대신 source resource opener를 주입해 loader에 무관한 LocalHelpDocs 정책을 직접 실행한다.
 * It injects a source-resource opener instead of a real classpath so the loader-neutral LocalHelpDocs policy is executed directly.
 */

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

public final class LocalHelpDocsHarness {
    private static int assertions;
    private static void check(boolean ok, String message) {
        assertions++;
        if (!ok) throw new AssertionError(message);
    }

    public static void main(String[] args) throws Exception {
        Path root = Path.of(args.length > 0 ? args[0] : ".").toAbsolutePath().normalize();
        Path resources = root.resolve("kwc-standalone-frontend/src/main/resources");
        Path data = Files.createTempDirectory("kwc-help-harness-");
        LocalHelpDocs.ResourceOpener opener = name -> {
            Path file = resources.resolve(name).normalize();
            if (!file.startsWith(resources) || !Files.isRegularFile(file)) return null;
            return Files.newInputStream(file);
        };

        LocalHelpDocs.Resolved ko = LocalHelpDocs.resolve(data, opener, "ko-KR", "README.md");
        check("ko".equals(ko.effectiveLocale()), "ko-KR uses bundled Korean docs");
        check(!ko.custom(), "official Korean docs are bundled, not custom");
        check(!ko.englishFallback(), "official Korean docs do not mark English fallback");
        check(ko.markdown().contains("# KOKOTO WebChat"), "bundled Korean README loaded");

        LocalHelpDocs.Resolved de = LocalHelpDocs.resolve(data, opener, "de-DE", "README.md");
        check("en".equals(de.effectiveLocale()), "unsupported de-DE falls back to English");
        check(de.englishFallback(), "unsupported locale marks English fallback");

        Path deDir = data.resolve("docs/de-DE");
        Files.createDirectories(deDir);
        Files.writeString(deDir.resolve("README.md"), "# Lokale Hilfe\n\n<unsafe>\n", StandardCharsets.UTF_8);
        LocalHelpDocs.Resolved custom = LocalHelpDocs.resolve(data, opener, "de-DE", "README.md");
        check(custom.custom(), "custom locale wins over English fallback");
        check("de-DE".equals(custom.effectiveLocale()), "custom locale name preserved");
        check(custom.markdown().contains("<unsafe>"), "resolver preserves Markdown text for later HTML escaping");

        LocalHelpDocs.Resolved missingCustomPage = LocalHelpDocs.resolve(data, opener, "de-DE", "01-installation.md");
        check(!missingCustomPage.custom(), "missing custom page falls back safely");
        check("en".equals(missingCustomPage.effectiveLocale()), "missing custom page falls back to bundled English");

        check("README.md".equals(LocalHelpDocs.canonicalPage("../../config.yml")), "page traversal input maps to README");
        check("en".equals(LocalHelpDocs.normalizeRequestedLocale("../../evil")), "invalid locale input maps to English");
        check("pt-BR".equals(LocalHelpDocs.normalizeRequestedLocale("pt_br")), "safe locale canonicalization");

        LocalHelpDocs.installTranslationTemplate(data, opener, new CoreLogger() {
            public void info(String message) {}
            public void warn(String message) { throw new AssertionError("template warning: " + message); }
        });
        Path template = data.resolve("docs/_template/en/README.md");
        check(Files.isRegularFile(template), "English translation template installed");
        check(Files.readString(template).contains("# KOKOTO WebChat"), "English template has documentation content");
        check(Files.isRegularFile(data.resolve("docs/TRANSLATING.md")), "translation guide installed");
        check(Files.isRegularFile(data.resolve("docs/_template/en/17-reference.md")), "complete English template installed");

        System.out.println("KWC_533_LOCAL_HELP_DOCS_PASS assertions=" + assertions);
    }
}
