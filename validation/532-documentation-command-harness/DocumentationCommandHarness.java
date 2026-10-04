package dev.kokoto.webchat;

/* KWC 파일 안내 / KWC file guide
 * /kchat docs 및 /kchat wiki의 언어 별칭과 URL 정책을 검증하는 회귀 테스트다.
 * Regression test for language aliases and URL routing used by /kchat docs and /kchat wiki.
 * 제품 런타임의 private helper를 reflection으로 호출해 loader와 무관한 core 정책을 직접 고정한다.
 * It invokes the production private helpers through reflection to pin the loader-neutral core policy directly.
 */

import java.lang.reflect.Method;

/** Verifies the language aliases and URL policy used by /kchat docs and /kchat wiki. */
public final class DocumentationCommandHarness {
    private static int assertions;
    private static void check(boolean ok, String message) {
        assertions++;
        if (!ok) throw new AssertionError(message);
    }
    public static void main(String[] args) throws Exception {
        Method language = GameCommandService.class.getDeclaredMethod("documentationLanguage", String.class, String.class);
        Method url = GameCommandService.class.getDeclaredMethod("documentationUrl", String.class, boolean.class);
        language.setAccessible(true);
        url.setAccessible(true);

        check("ko".equals(language.invoke(null, "korean", "en-US")), "korean alias");
        check("ko".equals(language.invoke(null, "한국어", "en-US")), "Korean native alias");
        check("ja".equals(language.invoke(null, "japanese", "en-US")), "japanese alias");
        check("zh-CN".equals(language.invoke(null, "中文", "en-US")), "Chinese native alias");
        check("ko".equals(language.invoke(null, "", "ko-KR")), "blank docs language falls back to configured UI language");
        check("en".equals(language.invoke(null, "unknown", "ko-KR")), "unknown explicit language safely falls back to English");
        check("de-DE".equals(language.invoke(null, "de-DE", "ko-KR")), "safe explicit custom locale is preserved for server translation packs");

        String wiki = String.valueOf(url.invoke(null, "en", true));
        String koDocs = String.valueOf(url.invoke(null, "ko", false));
        String koWiki = String.valueOf(url.invoke(null, "ko", true));
        check("https://github.com/KOKOTO-DEV/KOKOTO-WebChat/wiki".equals(wiki), "English wiki URL");
        check(koDocs.endsWith("/blob/main/docs/ko/README.md"), "localized docs URL");
        check(koWiki.equals(koDocs), "explicit non-English wiki language uses localized docs mirror");

        System.out.println("KWC_532_DOCUMENTATION_COMMAND_PASS assertions=" + assertions);
    }
}
