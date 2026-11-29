package dev.kokoto.webchat;

/* KWC 파일 안내 / KWC file guide
 * KwcVersion은 모든 loader/runtime이 공유하는 KOKOTO WebChat 제품 버전 식별자다.
 * KwcVersion is the shared KOKOTO WebChat product-version identifier used by every loader/runtime.
 *
 * 제품 릴리즈 버전과 config schema 버전을 섞지 않는다. config schema는 PortableConfigMigration.CONFIG_SCHEMA_VERSION에서 별도로 관리한다.
 * Keep the product release version separate from the config schema version, which is managed by PortableConfigMigration.CONFIG_SCHEMA_VERSION.
 */
public final class KwcVersion {
    public static final String PRODUCT_VERSION = "5.4.0";
    private KwcVersion() {}
}
