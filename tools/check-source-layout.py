"""Check the public source layout and local documentation links without network access."""
from pathlib import Path
from urllib.parse import unquote
import re

root=Path(__file__).resolve().parents[1]
checks=0
def check(value,message):
    global checks
    checks+=1
    if not value:raise AssertionError(message)

for name in ('README.md','README_KO.md','README_JA.md','README_ZH_CN.md','BUILDING.md','CONTRIBUTING.md','LICENSE','THIRD_PARTY_NOTICES.md','pom.xml'):
    check((root/name).is_file(),f'missing public entry point: {name}')
check(not (root/'docs/development').exists(),'private checkpoint directory must not be published')
check(not [p for p in root.glob('KWC-*') if p.is_file()],'private investigation reports must not be in repository root')
for p in (root/'distribution').rglob('*'):
    if not p.is_file():continue
    check(not re.search(r'5\.[123]\.',p.name),f'obsolete distribution input: {p}')
    check(not re.search(r'RECOVERED_DRAFT_IDS|RELEASE_REVIEW|CP4|FIX_\d{8}',p.name),f'private publishing/investigation artifact: {p}')
for p in (root/'validation').iterdir():
    check(not re.match(r'^(?:\d{3}|rc\d+|26\.3)-',p.name),f'non-descriptive test path: {p}')
for p in root.rglob('*.md'):
    if any(part in {'.build-cache','build','target','.jdks','.git'} for part in p.parts):continue
    text=re.sub(r'```.*?```','',p.read_text(encoding='utf-8-sig'),flags=re.S)
    for target in re.findall(r'!?\[[^\]]*\]\(([^)]+)\)',text):
        target=target.strip().strip('<>')
        if re.match(r'^[a-z][a-z0-9+.-]*:',target,re.I) or target.startswith('#'):continue
        target=unquote(target.split('#',1)[0].split('?',1)[0])
        if target:check((p.parent/target).exists(),f'broken link: {p.relative_to(root)} -> {target}')
print(f'SOURCE_LAYOUT_PASS checks={checks}')
