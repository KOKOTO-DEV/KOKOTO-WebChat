// KWC 파일 안내 / KWC file guide
// 웹 계정 web: 접두사 생략 규칙을 검증하는 회귀 테스트이다.
// Regression test for safe optional web: login aliases.

import dev.kokoto.webchat.WebAccountIdentity;
public class WebLoginAliasHarness {
  static int checks = 0;
  static void test(String input, boolean allow, boolean collision, String expected) {
    String actual = WebAccountIdentity.resolvePasswordLogin(input, allow, collision);
    if (!expected.equals(actual)) throw new AssertionError("input="+input+" actual="+actual+" expected="+expected);
    checks++;
  }
  public static void main(String[] args) {
    test("sowon1030", false, false, "sowon1030");
    test("sowon1030", true, false, "web:sowon1030");
    test("sowon1030", true, true, "sowon1030");
    test("web:sowon1030", true, false, "web:sowon1030");
    test("web:sowon1030", false, true, "web:sowon1030");
    test("_User_", true, false, "web:_User_");
    test("123", true, false, "web:123");
    test("UsEr", true, false, "web:UsEr");
    test("a", true, false, "a");
    test("over16charactersID", true, false, "over16charactersID");
    test("local:sowon1030", true, false, "local:sowon1030");
    test("uuid:123", true, false, "uuid:123");
    test(" user! ", true, false, "user!");
    test(" Player_01 ", true, false, "web:Player_01");
    test("", true, false, "");
    test(null, true, false, "");
    System.out.println("KWC_540_CP4H_WEB_LOGIN_ALIAS_PASS checks="+checks);
  }
}
