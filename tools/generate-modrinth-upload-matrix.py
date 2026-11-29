#!/usr/bin/env python3
import argparse, json
from pathlib import Path

PRODUCT='5.4.0'
FABRIC=['1.18.2','1.19.2','1.19.4','1.20.1','1.20.2','1.20.4','1.20.6','1.21.1','1.21.3','1.21.4','1.21.5','1.21.8','1.21.10','1.21.11','26.1.2','26.2','26.3']
NEOFORGE=['1.20.2','1.20.4','1.20.6','1.21.1','1.21.3','1.21.4','1.21.5','1.21.8','1.21.10','1.21.11','26.1.2','26.2','26.3']
FORGE=['1.18.2','1.19.2','1.19.4','1.20.1','1.20.2','1.20.4','1.20.6','1.21.1','1.21.3','1.21.4','1.21.5','1.21.8','1.21.10','1.21.11','26.1.2','26.2','26.3']
BUKKIT_GAMES=sorted(set(FABRIC+NEOFORGE+FORGE), key=lambda x:[int(p) for p in x.split('.')])

def entry(loader, mc, filename, game_versions=None, loaders=None):
    suffix = loader if mc is None else f'{loader}.{mc}'
    return {
      'name': f'KOKOTO WebChat {PRODUCT} {loader.title()}' + (f' {mc}' if mc else ''),
      'version_number': f'{PRODUCT}+{suffix}',
      'version_type': 'release',
      'game_versions': game_versions or [mc],
      'loaders': loaders or [loader],
      'primary_file': filename,
      'files': [filename],
    }

def build_matrix():
    out=[entry('bukkit', None, f'KOKOTO-WebChat-{PRODUCT}-Bukkit-1.18-26.3.jar', BUKKIT_GAMES, ['bukkit','paper','purpur','spigot'])]
    for loader, targets, label in [('fabric',FABRIC,'Fabric'),('neoforge',NEOFORGE,'NeoForge'),('forge',FORGE,'Forge')]:
        for mc in targets:
            out.append(entry(loader, mc, f'KOKOTO-WebChat-{PRODUCT}-{label}-{mc}.jar'))
    return out

def main():
    ap=argparse.ArgumentParser(description='Generate one-Modrinth-version-per-deployable-JAR publication matrix.')
    ap.add_argument('--release-dir', type=Path, help='Optional release-5.4.0 directory; verifies all matrix files exist.')
    ap.add_argument('--output', type=Path, default=Path('distribution/modrinth/UPLOAD_MATRIX_5.4.0.json'))
    args=ap.parse_args()
    matrix=build_matrix()
    assert len(matrix)==48, len(matrix)
    if args.release_dir:
        missing=[x['primary_file'] for x in matrix if not (args.release_dir/x['primary_file']).is_file()]
        if missing:
            raise SystemExit('Missing release files:\n'+'\n'.join(missing))
    payload={
      'product_version':PRODUCT,
      'policy':'one deployable JAR per Modrinth version; never attach alternate game/loader JARs as additional files',
      'count':len(matrix),
      'versions':matrix,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'MODRINTH_UPLOAD_MATRIX_PASS versions={len(matrix)} output={args.output}')
if __name__=='__main__': main()
