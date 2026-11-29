import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=json.loads((root/'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').read_text(encoding='utf-8'))
rows=p['versions']; assert p['count']==48==len(rows)
assert len({r['version_number'] for r in rows})==48
for r in rows:
    assert len(r['files'])==1 and r['files'][0]==r['primary_file']
    if r['loaders'] in (['fabric'],['neoforge'],['forge']): assert len(r['game_versions'])==1
for loader,label in [('fabric','Fabric'),('neoforge','NeoForge'),('forge','Forge')]:
    r=next(x for x in rows if x['loaders']==[loader] and x['game_versions']==['1.21.10'])
    assert r['primary_file']==f'KOKOTO-WebChat-5.4.0-{label}-1.21.10.jar'
    assert r['version_number']==f'5.4.0+{loader}.1.21.10'
print('KWC_540_MODRINTH_MATRIX_PASS versions=48 exact_1_21_10=3')
