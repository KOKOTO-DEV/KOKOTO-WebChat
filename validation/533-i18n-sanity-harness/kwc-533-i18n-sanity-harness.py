#!/usr/bin/env python3
from collections import Counter
from pathlib import Path
import re
ROOT = Path(__file__).resolve().parents[2]
LANG_DIR = ROOT / 'kwc-platform-bukkit/src/main/resources/lang'
LOCALES = ('en-US','ko-KR','ja-JP','zh-CN')
PH = re.compile(r'\{[A-Za-z0-9_.-]+\}')
HANGUL = re.compile(r'[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]')
KANA = re.compile(r'[\u3040-\u30ff]')
MOJIBAKE = re.compile(r'\ufffd|Ã|Â|â€|┬À')
ALLOW_HANGUL = {'web.admin.filterGuideEvasionText'}
assertions=0
def check(v,m):
    global assertions
    assertions += 1
    if not v: raise AssertionError('FAIL: '+m)
def parse(path):
    stack=[]; vals={}; seen=set(); dup=[]
    for raw in path.read_text(encoding='utf-8').splitlines():
        if not raw.strip() or raw.lstrip().startswith('#') or raw.lstrip().startswith('-'): continue
        m=re.match(r'^(\s*)([^:#][^:]*):(?:\s*(.*))?$',raw)
        if not m: continue
        indent=len(m.group(1).replace('\t','  ')); key=m.group(2).strip(); value=(m.group(3) or '').strip()
        if len(key)>=2 and key[0]==key[-1] and key[0] in "\"'": key=key[1:-1]
        while stack and stack[-1][0] >= indent: stack.pop()
        full='.'.join([x[1] for x in stack]+[key])
        if value and value not in {'|','>'}:
            if full in seen: dup.append(full)
            seen.add(full)
            if len(value)>=2 and value[0]==value[-1] and value[0] in "\"'": value=value[1:-1]
            vals[full]=value
        else: stack.append((indent,key))
    return vals,dup
maps={}
for loc in LOCALES:
    p=LANG_DIR/(loc+'.yml'); check(p.is_file(),loc+' language file exists')
    vals,dup=parse(p); maps[loc]=vals
    check(not dup,loc+' has no duplicate scalar keys')
    check(len(vals)==1270,f'{loc} scalar key count is 1270 (got {len(vals)})')
    check(not MOJIBAKE.search(p.read_text(encoding='utf-8')),loc+' has no mojibake')
base=set(maps['en-US'])
for loc in LOCALES[1:]: check(set(maps[loc])==base,loc+' key set matches en-US')
for key in sorted(base):
    exp=Counter(PH.findall(maps['en-US'][key]))
    for loc in LOCALES[1:]: check(Counter(PH.findall(maps[loc][key]))==exp,f'{loc} placeholder parity for {key}')
for loc,vals in maps.items():
    for key,val in vals.items():
        if loc=='ko-KR': check(not KANA.search(val),f'ko-KR unexpected kana in {key}')
        if loc in {'en-US','ja-JP','zh-CN'} and key not in ALLOW_HANGUL: check(not HANGUL.search(val),f'{loc} unexpected Hangul in {key}')
cl=(ROOT/'CHANGELOG.md').read_text(encoding='utf-8')
check(not re.search(r'[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]',cl),'CHANGELOG is English-only')
check(not MOJIBAKE.search(cl),'CHANGELOG has no mojibake')
for loc in ('en','ko','ja','zh-CN'):
    for p in (ROOT/'docs'/loc).glob('*.md'):
        check(not MOJIBAKE.search(p.read_text(encoding='utf-8')),f'docs/{loc}/{p.name} has no mojibake')
print(f'KWC_533_I18N_SANITY_PASS assertions={assertions} keys={len(base)} locales={len(LOCALES)}')
