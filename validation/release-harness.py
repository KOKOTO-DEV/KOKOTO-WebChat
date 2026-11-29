from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
assert '<version>5.4.0</version>' in (root/'pom.xml').read_text()
assert 'PRODUCT_VERSION = "5.4.0"' in (root/'kwc-core/src/main/java/dev/kokoto/webchat/KwcVersion.java').read_text()
assert 'config-version: "5.4.0"' in (root/'kwc-platform-bukkit/src/main/resources/config.yml').read_text()
assert 'release-version: "5.4.0"' in (root/'kwc-platform-bukkit/src/main/resources/config.yml').read_text()
assert (root/'distribution/modrinth/RELEASE_NOTES_5.4.0.md').read_bytes()==(root/'distribution/curseforge/CHANGELOG_5.4.0.md').read_bytes()
for f in ['README.md','README_KO.md','README_JA.md','README_ZH_CN.md']:
 assert '5.4.0' in (root/f).read_text(encoding='utf-8')
m=json.loads((root/'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').read_text())
assert m['count']==48
assert 'release-5.4.0' in (root/'validate-release-windows.bat').read_text(encoding='utf-8')
print('KWC_540_RELEASE_PASS source_version=5.4.0 schema=5.4.0 matrix=48')
