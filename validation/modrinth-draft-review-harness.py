#!/usr/bin/env python3
"""CP10 local regression: review output, escaping, draft-only and no publish."""
import importlib.util
import hashlib
import json
from pathlib import Path
import tempfile
import sys

root = Path(__file__).resolve().parents[1]
src = root / 'tools/publish-modrinth-5.4.0.py'
spec = importlib.util.spec_from_file_location('kwc_modrinth_publisher', src)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
matrix = json.loads((root / 'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').read_text('utf-8'))

with tempfile.TemporaryDirectory(prefix='kwc-cp10-test-') as directory:
    workspace = Path(directory)
    records = []
    for index, meta in enumerate(matrix['versions']):
        content = f'{index}:{meta["version_number"]}'.encode('ascii')
        jar = workspace / meta['primary_file']
        jar.write_bytes(content)
        remote = {
            'id': f'ID{index:04}',
            'version_number': meta['version_number'],
            'status': 'draft',
            'version_type': meta['version_type'],
            'loaders': meta['loaders'],
            'game_versions': meta['game_versions'],
            'changelog': 'Sample <script>alert(1)</script> & changelog' if index == 0 else 'Sample safe notes',
            'files': [{ 'filename': jar.name, 'primary': True, 'size': len(content),
                        'hashes': {'sha512': hashlib.sha512(content).hexdigest()} }],
        }
        records.append(({'meta':meta,'path':jar,'sha256':hashlib.sha256(content).hexdigest()},remote))
    output = mod.save_draft_review_html(workspace, records)
    body = output.read_text('utf-8')
    assert body.count('<article class="entry">') == 48
    assert '<script>alert(1)</script>' not in body
    assert '&lt;script&gt;alert(1)&lt;/script&gt;' in body
    assert 'Content-Security-Policy' in body
    assert '48/48' in body
    assert 'Modrinth API token' not in body
    try:
        bad = list(records)
        bad[0] = (bad[0][0],dict(bad[0][1], status='listed'))
        mod.save_draft_review_html(workspace, bad)
    except mod.PublishError:
        pass
    else:
        raise AssertionError('public/listed version passed draft report check')
    try:
        mod.save_draft_review_html(workspace, records[:-1])
    except mod.PublishError:
        pass
    else:
        raise AssertionError('missing draft passed report check')
    print('PASS: 48 draft metadata records and hashes, static HTML output, HTML escaping, CSP, rejects listed/missing')
