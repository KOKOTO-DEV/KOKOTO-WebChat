/* KWC 파일 안내 / KWC file guide
 * UploadRetentionHarness는 5.3.3 업로드 retention과 원본 파일명 정규화 회귀를 검증한다.
 * UploadRetentionHarness verifies the KWC 5.3.3 upload-retention and original-filename normalization regressions.
 *
 * 실제 파일 삭제 정책은 WebChatServer에 남기고 이 harness는 외부 의존 없이 안정적인 파일명 계약을 고정한다.
 * Keep deletion policy in WebChatServer; this harness pins the filename contract without external dependencies.
 */
import java.lang.reflect.Method;

public final class UploadRetentionHarness {
    private static int assertions;
    private static void eq(String expected, String actual, String message) {
        assertions++;
        if (!expected.equals(actual)) throw new AssertionError(message + ": expected=" + expected + " actual=" + actual);
    }
    public static void main(String[] args) throws Exception {
        Class<?> server = Class.forName("dev.kokoto.webchat.WebChatServer");
        Method sanitize = server.getDeclaredMethod("sanitizeFileName", String.class);
        sanitize.setAccessible(true);
        eq("My-Screenshot-01.png", (String)sanitize.invoke(null, "My Screenshot 01.png"), "ASCII spaces");
        eq("내-스크린샷-01.png", (String)sanitize.invoke(null, "내  스크린샷 01.png"), "Unicode name spaces");
        eq("foo-bar.txt", (String)sanitize.invoke(null, "foo\tbar.txt"), "tab whitespace");
        eq("a_b-c.png", (String)sanitize.invoke(null, "a_b-c.png"), "existing separators");
        eq("-keep-leading.txt", (String)sanitize.invoke(null, "-keep-leading.txt"), "existing leading hyphen");
        eq("spaced-name-.jpg", (String)sanitize.invoke(null, "  spaced name .jpg  "), "boundary whitespace");
        System.out.println("KWC_533_UPLOAD_FILENAME_PASS assertions=" + assertions);
    }
}
