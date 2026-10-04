package dev.kokoto.webchat;

/* KWC 파일 안내 / KWC file guide
 * LocalHelpHtml은 내장/사용자 Markdown Help를 실행 가능한 raw HTML 없이 읽기 좋은 HTML 문서로 변환한다.
 * LocalHelpHtml converts bundled/custom Markdown Help into readable HTML without permitting executable raw HTML.
 * 링크는 공식 Help page 목록과 http(s)/mailto만 허용하고 문서 내부 .md 링크는 같은 로컬 Help endpoint로 다시 매핑한다.
 * Links are limited to canonical Help pages and http(s)/mailto targets; internal .md links are remapped to the same local Help endpoint.
 */

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Small dependency-free Markdown renderer for KWC's controlled documentation subset. */
public final class LocalHelpHtml {
    private static final Pattern HEADING = Pattern.compile("^(#{1,6})\\s+(.+)$");
    private static final Pattern UL = Pattern.compile("^\\s*[-*+]\\s+(.+)$");
    private static final Pattern OL = Pattern.compile("^\\s*\\d+[.)]\\s+(.+)$");
    private static final Pattern TABLE_RULE = Pattern.compile("^\\s*\\|?\\s*:?-{3,}:?\\s*(?:\\|\\s*:?-{3,}:?\\s*)+\\|?\\s*$");
    private static final Pattern SAFE_FRAGMENT = Pattern.compile("[A-Za-z0-9._~!$&'()*+,;=:@%/?-]*");

    private LocalHelpHtml() {}

    public static String render(String markdown, String requestedLocale) {
        String[] lines = String.valueOf(markdown == null ? "" : markdown).replace("\r\n", "\n").replace('\r', '\n').split("\n", -1);
        StringBuilder out = new StringBuilder(Math.max(512, markdown == null ? 512 : markdown.length() + 256));
        boolean code = false;
        String codeLanguage = "";
        String listTag = "";
        StringBuilder paragraph = new StringBuilder();

        for (int i = 0; i < lines.length; i++) {
            String line = lines[i];
            String trimmed = line.trim();

            if (code) {
                if (trimmed.startsWith("```")) {
                    out.append("</code></pre>\n");
                    code = false;
                    codeLanguage = "";
                } else {
                    out.append(esc(line)).append('\n');
                }
                continue;
            }

            if (trimmed.startsWith("```")) {
                flushParagraph(out, paragraph, requestedLocale);
                listTag = closeList(out, listTag);
                codeLanguage = trimmed.length() > 3 ? safeCssToken(trimmed.substring(3).trim()) : "";
                out.append("<pre class=\"code-block\"><code");
                if (!codeLanguage.isBlank()) out.append(" class=\"language-").append(esc(codeLanguage)).append("\"");
                out.append(">");
                code = true;
                continue;
            }

            if (trimmed.isBlank()) {
                flushParagraph(out, paragraph, requestedLocale);
                listTag = closeList(out, listTag);
                continue;
            }

            Matcher heading = HEADING.matcher(line);
            if (heading.matches()) {
                flushParagraph(out, paragraph, requestedLocale);
                listTag = closeList(out, listTag);
                int level = heading.group(1).length();
                String text = heading.group(2).trim();
                out.append("<h").append(level).append(" id=\"").append(esc(slug(text))).append("\">")
                        .append(inline(text, requestedLocale)).append("</h").append(level).append(">\n");
                continue;
            }

            if (trimmed.equals("---") || trimmed.equals("***") || trimmed.equals("___")) {
                flushParagraph(out, paragraph, requestedLocale);
                listTag = closeList(out, listTag);
                out.append("<hr>\n");
                continue;
            }

            if (line.contains("|") && i + 1 < lines.length && TABLE_RULE.matcher(lines[i + 1]).matches()) {
                flushParagraph(out, paragraph, requestedLocale);
                listTag = closeList(out, listTag);
                List<String> headers = splitTable(line);
                i++;
                List<List<String>> rows = new ArrayList<>();
                while (i + 1 < lines.length) {
                    String candidate = lines[i + 1];
                    if (candidate.trim().isBlank() || !candidate.contains("|")) break;
                    rows.add(splitTable(candidate));
                    i++;
                }
                out.append("<div class=\"table-wrap\"><table><thead><tr>");
                for (String cell : headers) out.append("<th>").append(inline(cell, requestedLocale)).append("</th>");
                out.append("</tr></thead><tbody>");
                for (List<String> row : rows) {
                    out.append("<tr>");
                    for (int c = 0; c < headers.size(); c++) {
                        String cell = c < row.size() ? row.get(c) : "";
                        out.append("<td>").append(inline(cell, requestedLocale)).append("</td>");
                    }
                    out.append("</tr>");
                }
                out.append("</tbody></table></div>\n");
                continue;
            }

            if (trimmed.startsWith(">")) {
                flushParagraph(out, paragraph, requestedLocale);
                listTag = closeList(out, listTag);
                StringBuilder quote = new StringBuilder();
                while (true) {
                    String q = lines[i].trim();
                    if (!q.startsWith(">")) break;
                    if (quote.length() > 0) quote.append(' ');
                    quote.append(q.substring(1).trim());
                    if (i + 1 >= lines.length || !lines[i + 1].trim().startsWith(">")) break;
                    i++;
                }
                out.append("<blockquote><p>").append(inline(quote.toString(), requestedLocale)).append("</p></blockquote>\n");
                continue;
            }

            Matcher ul = UL.matcher(line);
            Matcher ol = OL.matcher(line);
            if (ul.matches() || ol.matches()) {
                flushParagraph(out, paragraph, requestedLocale);
                String desired = ul.matches() ? "ul" : "ol";
                if (!desired.equals(listTag)) {
                    listTag = closeList(out, listTag);
                    out.append('<').append(desired).append(">\n");
                    listTag = desired;
                }
                String item = ul.matches() ? ul.group(1) : ol.group(1);
                out.append("<li>").append(inline(item, requestedLocale)).append("</li>\n");
                continue;
            }

            if (!listTag.isBlank()) listTag = closeList(out, listTag);
            if (paragraph.length() > 0) paragraph.append(' ');
            paragraph.append(trimmed);
        }

        if (code) out.append("</code></pre>\n");
        flushParagraph(out, paragraph, requestedLocale);
        closeList(out, listTag);
        return out.toString();
    }

    public static String onlineDocumentationUrl(String requestedLocale, String page) {
        String official = LocalHelpDocs.officialLocale(requestedLocale);
        if (official == null) official = "en";
        String canonical = LocalHelpDocs.canonicalPage(page);
        return "https://github.com/KOKOTO-DEV/KOKOTO-WebChat/blob/main/docs/" + official + "/" + canonical;
    }

    public static String onlineWikiUrl() {
        return "https://github.com/KOKOTO-DEV/KOKOTO-WebChat/wiki";
    }

    private static void flushParagraph(StringBuilder out, StringBuilder paragraph, String locale) {
        if (paragraph.length() == 0) return;
        out.append("<p>").append(inline(paragraph.toString(), locale)).append("</p>\n");
        paragraph.setLength(0);
    }

    private static String closeList(StringBuilder out, String listTag) {
        if (!listTag.isBlank()) out.append("</").append(listTag).append(">\n");
        return "";
    }

    private static List<String> splitTable(String line) {
        String s = line.trim();
        if (s.startsWith("|")) s = s.substring(1);
        if (s.endsWith("|")) s = s.substring(0, s.length() - 1);
        String[] raw = s.split("\\|", -1);
        List<String> cells = new ArrayList<>(raw.length);
        for (String cell : raw) cells.add(cell.trim());
        return cells;
    }

    private static String inline(String raw, String locale) {
        String text = String.valueOf(raw == null ? "" : raw);
        StringBuilder out = new StringBuilder(text.length() + 32);
        for (int i = 0; i < text.length();) {
            if (text.startsWith("**", i)) {
                int end = text.indexOf("**", i + 2);
                if (end > i + 2) {
                    out.append("<strong>").append(inline(text.substring(i + 2, end), locale)).append("</strong>");
                    i = end + 2;
                    continue;
                }
            }
            if (text.charAt(i) == '`') {
                int end = text.indexOf('`', i + 1);
                if (end > i + 1) {
                    out.append("<code>").append(esc(text.substring(i + 1, end))).append("</code>");
                    i = end + 1;
                    continue;
                }
            }
            if (text.startsWith("![", i)) {
                int close = text.indexOf("](", i + 2);
                if (close > i + 2) {
                    int end = text.indexOf(')', close + 2);
                    if (end > close + 2) {
                        String alt = text.substring(i + 2, close);
                        String target = text.substring(close + 2, end).trim();
                        String src = resolveImageSrc(target);
                        if (src != null) {
                            out.append("<figure class=\"doc-image\"><img src=\"").append(esc(src))
                                    .append("\" alt=\"").append(esc(alt)).append("\" loading=\"lazy\">")
                                    .append("<figcaption>").append(esc(alt)).append("</figcaption></figure>");
                        } else {
                            out.append(esc(alt));
                        }
                        i = end + 1;
                        continue;
                    }
                }
            }
            if (text.charAt(i) == '[') {
                int close = text.indexOf("](", i + 1);
                if (close > i + 1) {
                    int end = text.indexOf(')', close + 2);
                    if (end > close + 2) {
                        String label = text.substring(i + 1, close);
                        String target = text.substring(close + 2, end).trim();
                        String href = resolveHref(target, locale);
                        if (href != null) {
                            out.append("<a href=\"").append(esc(href)).append("\"");
                            if (href.startsWith("http://") || href.startsWith("https://")) out.append(" target=\"_blank\" rel=\"noopener noreferrer\"");
                            out.append('>').append(inline(label, locale)).append("</a>");
                            i = end + 1;
                            continue;
                        }
                    }
                }
            }
            if (text.startsWith("https://", i) || text.startsWith("http://", i)) {
                int end = i;
                while (end < text.length() && !Character.isWhitespace(text.charAt(end)) && "<>\"".indexOf(text.charAt(end)) < 0) end++;
                while (end > i && ".,;:!?".indexOf(text.charAt(end - 1)) >= 0) end--;
                String url = text.substring(i, end);
                out.append("<a href=\"").append(esc(url)).append("\" target=\"_blank\" rel=\"noopener noreferrer\">")
                        .append(esc(url)).append("</a>");
                i = end;
                continue;
            }
            if (text.charAt(i) == '*' && (i == 0 || text.charAt(i - 1) != '*')) {
                int end = text.indexOf('*', i + 1);
                if (end > i + 1) {
                    out.append("<em>").append(inline(text.substring(i + 1, end), locale)).append("</em>");
                    i = end + 1;
                    continue;
                }
            }
            appendEscapedChar(out, text.charAt(i));
            i++;
        }
        return out.toString();
    }

    private static String resolveImageSrc(String raw) {
        String target = String.valueOf(raw == null ? "" : raw).trim().replace('\\', '/');
        if (target.startsWith("../assets/ui/")) target = target.substring(3);
        else if (target.startsWith("assets/ui/")) target = target;
        else return null;
        if (!target.matches("assets/ui/[A-Za-z0-9._-]+\\.(?:svg|png|webp)")) return null;
        return "help/" + target;
    }

    private static String resolveHref(String raw, String locale) {
        String target = String.valueOf(raw == null ? "" : raw).trim();
        if (target.isBlank()) return null;
        String lower = target.toLowerCase(Locale.ROOT);
        if (lower.startsWith("https://") || lower.startsWith("http://") || lower.startsWith("mailto:")) return target;
        if (target.startsWith("#")) {
            String fragment = target.substring(1);
            return SAFE_FRAGMENT.matcher(fragment).matches() ? "#" + fragment : null;
        }
        String fragment = "";
        int hash = target.indexOf('#');
        if (hash >= 0) {
            fragment = target.substring(hash + 1);
            target = target.substring(0, hash);
            if (!SAFE_FRAGMENT.matcher(fragment).matches()) fragment = "";
        }
        if (target.startsWith("./")) target = target.substring(2);
        if (!LocalHelpDocs.PAGES.contains(target)) return null;
        String href = "?lang=" + enc(LocalHelpDocs.normalizeRequestedLocale(locale)) + "&page=" + enc(target);
        if (!fragment.isBlank()) href += "#" + fragment;
        return href;
    }

    private static String slug(String markdownText) {
        String s = markdownText.replaceAll("`([^`]*)`", "$1").replace("**", "").replace("*", "").trim().toLowerCase(Locale.ROOT);
        StringBuilder out = new StringBuilder();
        boolean dash = false;
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (Character.isLetterOrDigit(c) || c == '_' || c == '-') {
                if (dash && out.length() > 0 && out.charAt(out.length() - 1) != '-') out.append('-');
                dash = false;
                out.append(c);
            } else if (Character.isWhitespace(c) || c == '/' || c == ':' || c == '.') {
                dash = true;
            }
        }
        while (out.length() > 0 && out.charAt(out.length() - 1) == '-') out.setLength(out.length() - 1);
        return out.length() == 0 ? "section" : out.toString();
    }

    private static String safeCssToken(String value) {
        return String.valueOf(value == null ? "" : value).replaceAll("[^A-Za-z0-9_-]", "");
    }

    private static String enc(String value) {
        return URLEncoder.encode(String.valueOf(value == null ? "" : value), StandardCharsets.UTF_8).replace("+", "%20");
    }

    private static String esc(String value) {
        StringBuilder out = new StringBuilder();
        String s = String.valueOf(value == null ? "" : value);
        for (int i = 0; i < s.length(); i++) appendEscapedChar(out, s.charAt(i));
        return out.toString();
    }

    private static void appendEscapedChar(StringBuilder out, char c) {
        switch (c) {
            case '&' -> out.append("&amp;");
            case '<' -> out.append("&lt;");
            case '>' -> out.append("&gt;");
            case '"' -> out.append("&quot;");
            case '\'' -> out.append("&#39;");
            default -> out.append(c);
        }
    }
}
