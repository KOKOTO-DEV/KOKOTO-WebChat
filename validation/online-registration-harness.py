#!/usr/bin/env python3
"""Source/contract sanity checks. Not a replacement for multi-loader integration tests."""
from pathlib import Path
import yaml
root=Path(__file__).resolve().parents[1]
core=root/'kwc-core/src/main/java/dev/kokoto/webchat'
assert 'onlineRegistrationEnabled = false' in (core/'ConfigValues.java').read_text()
assert '"/auth/register"' in (core/'WebChatServer.java').read_text()
assert '"auth-register:"' in (core/'WebChatServer.java').read_text()
assert 'auth.registerOnlineAccount(' in (core/'WebChatServer.java').read_text()
assert 'registerOnlineAccount' in (core/'WebChatAuth.java').read_text()
assert 'registerOnlineAccount' in (core/'WebChatStorage.java').read_text()
paths=[('kwc-platform-bukkit/src/main/java/dev/kokoto/webchat/AuthManager.java','kwc-platform-bukkit/src/main/java/dev/kokoto/webchat/Storage.java','kwc-platform-bukkit/src/main/java/dev/kokoto/webchat/BukkitConfigValuesLoader.java'),('kwc-platform-fabric/src/common/java/dev/kokoto/webchat/fabric/FabricAuthManager.java','kwc-platform-fabric/src/common/java/dev/kokoto/webchat/fabric/FabricStorage.java','kwc-platform-fabric/src/common/java/dev/kokoto/webchat/fabric/FabricConfigValuesLoader.java'),('kwc-platform-forge/src/common/java/dev/kokoto/webchat/forge/ForgeAuthManager.java','kwc-platform-forge/src/common/java/dev/kokoto/webchat/forge/ForgeStorage.java','kwc-platform-forge/src/common/java/dev/kokoto/webchat/forge/ForgeConfigValuesLoader.java'),('kwc-platform-neoforge/src/common/java/dev/kokoto/webchat/neoforge/NeoForgeAuthManager.java','kwc-platform-neoforge/src/common/java/dev/kokoto/webchat/neoforge/NeoForgeStorage.java','kwc-platform-neoforge/src/common/java/dev/kokoto/webchat/neoforge/NeoForgeConfigValuesLoader.java')]
for auth,storage,config in paths:
 a=(root/auth).read_text();s=(root/storage).read_text();c=(root/config).read_text()
 for term in ('registerOnlineAccount','registration_disabled','username_unavailable','Role.USER','sessionDurationMillis'):
  assert term in a,(auth,term)
 for term in ('public synchronized Account registerOnlineAccount','"local:" + loginName','"web:" + normalized','Role.USER','SecurityUtil.hashPassword','usernameIndex.containsKey(loginName)'):
  assert term in s,(storage,term)
 assert 'c.getBoolean("auth.online-registration", false)' in c,config
ui=(root/'frontend/inner/110-auth-dm-core.js').read_text()
for term in ('kwc-register-pane','kwc-tab-register','/auth/register','onlineRegistrationEnabled','setLogin(res)'):
 assert term in ui,term
for locale in ('ko-KR','en-US','ja-JP','zh-CN'):
 d=yaml.safe_load((root/f'kwc-platform-bukkit/src/main/resources/lang/{locale}.yml').read_text())
 assert len(d['web']['registration'])==11
for name in ('config.yml','config-templates/config-ko-KR.yml','config-templates/config-ja-JP.yml','config-templates/config-zh-CN.yml'):
 c=yaml.safe_load((root/'kwc-platform-bukkit/src/main/resources'/name).read_text())
 assert c['auth']['online-registration'] is False
print('PASS: 4 loader auth+storage+config paths, 4 default-off configs, 4 locales, HTTP handler, frontend signup wiring')

# Java Edition-style usernames: 3-16 ASCII letters, digits, or underscore.
import re
name_pattern = re.compile(r"^[A-Za-z0-9_]{3,16}$")
for valid in ("abc", "_Lotuss_", "123Player", "sowon1030", "Name_With16Char"[:16], "___"):
 assert name_pattern.fullmatch(valid), valid
for invalid in ("ab", "12345678901234567", "name-hyphen", "space name", "한글이름", "a.b", ""):
 assert not name_pattern.fullmatch(invalid), invalid
for auth, storage, _ in paths:
 assert '"[A-Za-z0-9_]{3,16}"' in (root / auth).read_text(), auth
 assert '"[A-Za-z0-9_]{3,16}"' in (root / storage).read_text(), storage
assert 'maxlength="16"' in ui
assert '/^[A-Za-z0-9_]{3,16}$/' in ui

print("PASS: Java Edition-style registration username rules for all loaders + UI")
