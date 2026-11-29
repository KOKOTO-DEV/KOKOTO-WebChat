#!/usr/bin/env python3
"""KWC 5.4.0 release metadata/config parity gate; cannot substitute for a 48-target build."""
from pathlib import Path
import yaml, csv, re
root=Path(__file__).resolve().parents[1]
configroot=root/'kwc-platform-bukkit/src/main/resources'
configs=[configroot/'config.yml',*(configroot/'config-templates').glob('*.yml'),root/'distribution/config-reference-5.4.0.yml']
def flatten(x,prefix=''):
 out={}
 if isinstance(x,dict):
  for k,v in x.items():out.update(flatten(v,f'{prefix}.{k}' if prefix else str(k)))
 else:out[prefix]=x
 return out
reference=flatten(yaml.safe_load(configs[0].read_text(encoding='utf-8')))
assert reference['config-version']=='5.4.0' and reference['release-version']=='5.4.0'
assert reference['auth.online-registration'] is False
assert reference['auth.web-login-without-prefix'] is False
assert reference['auth.registration-password-min-length']==12
assert reference['auth.registration-password-max-length']==128
for config in configs[1:]:
 got=flatten(yaml.safe_load(config.read_text(encoding='utf-8')))
 assert got==reference, f'CONFIG_DRIFT {config}'
for kind in ('input-specs','semantics'):
 f=root/f'distribution/config-setting-{kind}-5.4.0.tsv'
 with f.open(encoding='utf-8') as h:lines=list(csv.DictReader(h,delimiter='\t'))
 assert len(lines)==len(reference) and set(x['path'] for x in lines)==set(reference),f
 for row in lines:
  assert yaml.safe_load(row['default_yaml'])==reference[row['path']],('TSV_DEFAULT_DRIFT',f,row['path'])
assert (root/'distribution/modrinth/RELEASE_NOTES_5.4.0.md').read_bytes()==(root/'distribution/curseforge/CHANGELOG_5.4.0.md').read_bytes()
for f in ('distribution/modrinth/DESCRIPTION.md','distribution/curseforge/DESCRIPTION.md'):
 t=(root/f).read_text();assert '5.4.0' in t and '5.3.4 is' not in t, f
assert '}, 5L, 5L, TimeUnit.MINUTES);' in (root/'kwc-core/src/main/java/dev/kokoto/webchat/WebChatServer.java').read_text()
for locale in ('en','ko','ja','zh-CN'):
 for f in ('01-installation.md','07-profiles-presence-blocking.md','15-upgrades-migration.md'):
  t=(root/'docs'/locale/f).read_text(encoding='utf-8')
  assert '5.4.0' in t,(locale,f)
  if f=='01-installation.md':
   assert 'config-version: "5.4.0"' in t,(locale,f)
   assert 'auth.online-registration: true' in t,(locale,f)
print(f'KWC_540_RELEASE_AUDIT_PASS config_keys={len(reference)} templates={len(configs)} release_notes=2 languages=4')
