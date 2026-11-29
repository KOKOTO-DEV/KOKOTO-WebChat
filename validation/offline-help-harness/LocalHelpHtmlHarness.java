package dev.kokoto.webchat;

/* KWC 파일 안내 / KWC file guide
 * Local Help Markdown renderer의 HTML 구조, 내부 링크, 온라인 링크, raw-HTML 차단을 실제 Core 코드로 검증한다.
 * Executes the production Local Help Markdown renderer to verify HTML structure, internal links, online links, and raw-HTML blocking.
 */

public final class LocalHelpHtmlHarness {
    private static int assertions;
    private static void check(boolean ok, String message) {
        assertions++;
        if (!ok) throw new AssertionError(message);
    }

    public static void main(String[] args) {
        String md = "# Help title\n\n"
                + "Read **bold**, *emphasis*, and `code`.\n\n"
                + "1. [Install](01-installation.md)\n"
                + "2. [Section](02-public-chat.md#how-to-use)\n\n"
                + "> quoted note\n\n"
                + "| Name | Value |\n| --- | --- |\n| A | B |\n\n"
                + "```yaml\nunsafe: <script>alert(1)</script>\n```\n\n"
                + "<script>alert('raw')</script>\n\n"
                + "![Example](../assets/ui-mock/notifications-settings.svg)\n\n"
                + "![Blocked](https://example.com/remote.png)\n\n"
                + "https://github.com/KOKOTO-DEV/KOKOTO-WebChat\n";
        String html = LocalHelpHtml.render(md, "ko-KR");
        check(html.contains("<h1 id=\"help-title\">Help title</h1>"), "heading is semantic HTML with anchor");
        check(html.contains("<strong>bold</strong>"), "bold is rendered");
        check(html.contains("<em>emphasis</em>"), "emphasis is rendered");
        check(html.contains("<code>code</code>"), "inline code is rendered");
        check(html.contains("?lang=ko-KR&amp;page=01-installation.md"), "internal document link stays on local Help");
        check(html.contains("?lang=ko-KR&amp;page=02-public-chat.md#how-to-use"), "internal anchor link stays on local Help");
        check(html.contains("<blockquote><p>quoted note</p></blockquote>"), "blockquote is rendered");
        check(html.contains("<table>"), "table is rendered");
        check(html.contains("<pre class=\"code-block\"><code class=\"language-yaml\">"), "fenced code block is rendered");
        check(!html.contains("<script>"), "raw/script HTML is never emitted");
        check(html.contains("&lt;script&gt;alert(1)&lt;/script&gt;"), "code HTML is escaped");
        check(html.contains("&lt;script&gt;alert(&#39;raw&#39;)&lt;/script&gt;"), "raw Markdown HTML is escaped");
        check(html.contains("<img src=\"help/assets/ui-mock/notifications-settings.svg\""), "bundled UI mock image is rendered through local Help asset path");
        check(html.contains("loading=\"lazy\""), "Help images use lazy loading");
        check(!html.contains("example.com/remote.png"), "remote Markdown images are not rendered");
        check(html.contains("target=\"_blank\" rel=\"noopener noreferrer\""), "external links open safely");
        check(LocalHelpHtml.onlineDocumentationUrl("ko-KR", "README.md").endsWith("/docs/ko/README.md"), "official locale online link uses matching language");
        check(LocalHelpHtml.onlineDocumentationUrl("de-DE", "01-installation.md").endsWith("/docs/en/01-installation.md"), "unsupported locale online link falls back to English");
        check(LocalHelpHtml.onlineWikiUrl().endsWith("/wiki"), "online Wiki link is available");
        System.out.println("KWC_533_LOCAL_HELP_HTML_PASS assertions=" + assertions);
    }
}
