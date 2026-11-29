"""Offline tests: CP9 recovery of 48 Modrinth private drafts, no duplicates."""
from pathlib import Path
import hashlib
import importlib.util
import csv
import contextlib
import io
import json
import subprocess
import sys
import tempfile
import zipfile
from unittest import mock

root = Path(__file__).resolve().parents[1]
script_path = root / 'tools' / 'publish-modrinth-5.4.0.py'
spec = importlib.util.spec_from_file_location('kwc_publisher', script_path)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
matrix = json.loads((root / 'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').read_text(encoding='utf-8'))['versions']
assert len(matrix) == 48
assert len({x['version_number'] for x in matrix}) == 48
assert 'purpur' in matrix[0]['loaders']

with tempfile.TemporaryDirectory(prefix='kwc-cp7-draft-test-') as td:
    temp = Path(td)
    collected = temp / 'collected-5.4.0' / '20261102-134129'
    status_rows = []
    for row in matrix:
        name = row['primary_file']
        platform = name.split('-')[3]
        target = collected / 'VALIDATED' / platform / name
        target.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(target, 'w') as z:
            z.writestr('test-marker.txt', 'synthetic archive for offline harness only')
        status_rows.append({'FileName': name, 'Status': 'VALIDATED', 'Sha256': hashlib.sha256(target.read_bytes()).hexdigest()})
    def write_rows():
        with (collected / 'STATUS.csv').open('w', newline='', encoding='utf-8') as f:
            w = csv.DictWriter(f, fieldnames=['FileName', 'Status', 'Sha256'])
            w.writeheader()
            w.writerows(status_rows)
    write_rows()
    assert len(mod.load_local(root, collected)) == 48
    def cmd(*args):
        import os
        clean_env = {key:value for key,value in os.environ.items() if key != 'MODRINTH_TOKEN'}
        return subprocess.run([sys.executable, str(script_path), '--project-root', str(root), '--collection', str(collected), *args], text=True, capture_output=True, stdin=subprocess.DEVNULL, env=clean_env, timeout=30)
    offline = cmd('--offline')
    assert offline.returncode == 0, offline.stderr
    assert 'Verified 48/48 JARs' in offline.stdout
    assert offline.stdout.count('[LOCAL') == 48

    # Legacy CP5 public publishing switch is always rejected.
    disabled = cmd('--publish', '--confirm', '5.4.0')
    assert disabled.returncode != 0
    assert 'disabled' in disabled.stderr, disabled.stderr
    missing_confirmation = cmd('--upload-drafts')
    assert missing_confirmation.returncode != 0
    assert 'requires --upload-drafts --confirm 5.4.0' in missing_confirmation.stderr
    # Model a non-interactive caller directly: Windows NUL handles may report
    # isatty=True even though no real terminal input is available.
    missing_args = [str(script_path), '--project-root', str(root), '--collection', str(collected), '--upload-drafts', '--confirm', '5.4.0']
    with mock.patch.object(mod.sys, 'argv', missing_args), \
         mock.patch.object(mod.sys.stdin, 'isatty', return_value=False), \
         mock.patch.dict(mod.os.environ, {'MODRINTH_TOKEN':''}), \
         contextlib.redirect_stdout(io.StringIO()):
        try:
            mod.main()
            raise AssertionError('Missing token must stop before network access')
        except mod.PublishError as ex:
            assert 'API token' in str(ex)

    first = matrix[1]
    fake = {'files': [{'filename': first['primary_file'], 'primary': True}],
            'game_versions': first['game_versions'], 'loaders': first['loaders'], 'status': 'draft'}
    assert mod.verify_remote_version(fake, first) is None
    for forbidden in ('listed', 'unlisted', 'archived'):
        fake['status'] = forbidden
        assert 'only private drafts' in mod.verify_remote_version(fake, first)
    fake['status'] = 'draft'
    fake['game_versions'] = ['26.3']
    assert 'game_versions mismatch' in mod.verify_remote_version(fake, first)

    body, ctype = mod.multipart_json_and_jar({'file_parts': ['jar'], 'primary_file': 'jar'}, 'example.jar', b'PKTEST')
    assert 'multipart/form-data; boundary=' in ctype
    assert b'name="data"' in body and b'name="jar"' in body and b'PKTEST' in body

    class Response(io.BytesIO):
        def __enter__(self): return self
        def __exit__(self, *args): self.close()
    jar_path = collected / 'VALIDATED' / 'Fabric' / first['primary_file']
    recorded = []
    def respond(req, timeout=120):
        recorded.append(req)
        return Response(json.dumps({'id': 'safeDraftId', 'status': 'draft'}).encode())
    with mock.patch.object(mod.urllib.request, 'urlopen', side_effect=respond):
        returned = mod.create_version('aihWl0Yb', 'private-token', first, jar_path, 'test release')
    assert returned['status'] == 'draft'
    assert b'"status": "draft"' in recorded[0].data
    assert b'"featured": false' in recorded[0].data
    assert b'"status": "listed"' not in recorded[0].data
    assert recorded[0].get_header('Authorization') == 'private-token'

    with mock.patch.object(mod.urllib.request, 'urlopen', return_value=Response(b'{"id":"danger","status":"listed"}')):
        try:
            mod.create_version('aihWl0Yb', 'private-token', first, jar_path, 'test release')
            raise AssertionError('Must reject non-draft server status')
        except mod.PublishError as ex:
            assert 'PRIVACY CHECK FAILED' in str(ex)

    # Modrinth allows duplicate version_number values for older releases.
    # Neither an unrelated 5.3.3 collision nor an exact repeated response
    # may prevent publishing unique 5.4.0 drafts.
    target_numbers = {v['version_number'] for v in matrix}
    old1 = {'version_number': '5.3.3', 'id': 'old-1', 'status': 'listed'}
    old2 = {'version_number': '5.3.3', 'id': 'old-2', 'status': 'draft'}
    target = {'version_number': first['version_number'], 'id': 'new-1', 'status': 'draft'}
    with mock.patch.object(mod, 'call_json', return_value=[old1, old2, target]):
        indexed = mod.remote_versions('aihWl0Yb', 'private-token', target_numbers)
    assert list(indexed) == [first['version_number']]
    assert indexed[first['version_number']]['id'] == 'new-1'

    with mock.patch.object(mod, 'call_json', return_value=[old1, old2, target, dict(target)]):
        indexed = mod.remote_versions('aihWl0Yb', 'private-token', target_numbers)
    assert len(indexed) == 1  # Same record repeated, not an ambiguous collision.

    conflicting = dict(target, id='new-2')
    with mock.patch.object(mod, 'call_json', return_value=[old1, old2, target, conflicting]):
        try:
            mod.remote_versions('aihWl0Yb', 'private-token', target_numbers)
            raise AssertionError('Different target IDs must stop uploads')
        except mod.PublishError as ex:
            assert 'Duplicate target version_number' in str(ex)

    # Synthetic imported registry: no operator-specific remote IDs in this repository.
    recovery_root = temp / 'recovery-project'
    imported = recovery_root / 'distribution/modrinth'
    imported.mkdir(parents=True)
    (imported/'UPLOAD_MATRIX_5.4.0.json').write_text((root/'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').read_text(encoding='utf-8'), encoding='utf-8')
    fixture_ids = {item['version_number']:f'TEST{index:03d}' for index,item in enumerate(matrix)}
    (imported/'RECOVERED_DRAFT_IDS_5.4.0.json').write_text(json.dumps({'project_id':'aihWl0Yb','version':'5.4.0','version_ids':fixture_ids}), encoding='utf-8')
    recovery = mod.load_version_ids(recovery_root, collected, 'aihWl0Yb', target_numbers)
    assert len(recovery) == 48
    assert len(set(recovery.values())) == 48
    assert recovery['5.4.0+bukkit'] == 'TEST000'
    assert recovery['5.4.0+forge.26.3'] == 'TEST047'
    for v in matrix:
        assert v['version_number'] in recovery

    # CP8 project-list lookup returns no private drafts even when authenticated;
    # CP9 must recover all 48 by individual version IDs and NEVER re-upload.
    jar_by_number = {x['meta']['version_number']: x for x in mod.load_local(root, collected)}
    id_to_number = {v: k for k, v in recovery.items()}
    called = []
    def recovered_by_id(url, token=None):
        assert token == 'private-token'
        version_id = url.rsplit('/', 1)[-1]
        assert version_id in id_to_number
        number = id_to_number[version_id]
        item = jar_by_number[number]
        meta = item['meta']
        called.append(version_id)
        return {'id': version_id, 'version_number': number, 'project_id': 'aihWl0Yb',
                'game_versions': meta['game_versions'], 'loaders': meta['loaders'],
                'status': 'draft', 'files': [{'filename': meta['primary_file'], 'primary': True,
                'hashes': {'sha512': hashlib.sha512(item['path'].read_bytes()).hexdigest()}}]}
    recovered_args = [str(script_path), '--project-root', str(recovery_root), '--collection', str(collected),
                      '--upload-drafts', '--confirm', '5.4.0']
    with mock.patch.object(mod.sys, 'argv', recovered_args), \
         mock.patch.dict(mod.os.environ, {'MODRINTH_TOKEN': 'private-token'}), \
         mock.patch.object(mod, 'remote_versions', return_value={}), \
         mock.patch.object(mod, 'call_json', side_effect=recovered_by_id), \
         mock.patch.object(mod, 'create_version', side_effect=AssertionError('Duplicate upload blocked')), \
         contextlib.redirect_stdout(io.StringIO()) as recovered_output:
        assert mod.main() == 0
    assert len(called) == 48 and len(set(called)) == 48
    assert 'All 48 private drafts already match' in recovered_output.getvalue()
    assert recovered_output.getvalue().count('[DRAFT   ') == 48

    # A recovered ID returning listed or 404 cannot trigger an upload.
    def listed_by_id(url, token=None):
        d = recovered_by_id(url, token)
        d['status'] = 'listed'
        return d
    with mock.patch.object(mod.sys, 'argv', recovered_args), \
         mock.patch.dict(mod.os.environ, {'MODRINTH_TOKEN': 'private-token'}), \
         mock.patch.object(mod, 'remote_versions', return_value={}), \
         mock.patch.object(mod, 'call_json', side_effect=listed_by_id), \
         mock.patch.object(mod, 'create_version', side_effect=AssertionError('Duplicate upload blocked')), \
         contextlib.redirect_stdout(io.StringIO()):
        try:
            mod.main()
            raise AssertionError('Listed status must fail closed')
        except mod.PublishError as ex:
            assert 'Existing Modrinth versions need manual review' in str(ex)

    # Full 48-item simulated NEW upload: use a fresh root without recovery
    # entries, then check persisted ledger and authenticated direct GET.
    newroot = temp / 'fresh-project'
    (newroot / 'distribution/modrinth').mkdir(parents=True)
    (newroot / 'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').write_text(
       (root / 'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').read_text(encoding='utf-8'), encoding='utf-8')
    staged = {}
    def simulate_upload(project_id, token, metadata, jar_file, notes):
        assert token == 'private-token'
        assert metadata['version_number'] not in staged
        version_id = f'TestDraft{len(staged):02d}'
        staged[metadata['version_number']] = {
            'id': version_id, 'project_id': project_id,
            'version_number': metadata['version_number'],
            'status': 'draft',
            'game_versions': metadata['game_versions'],
            'loaders': metadata['loaders'],
            'files': [{'filename': metadata['primary_file'], 'primary': True,
                       'hashes': {'sha512': hashlib.sha512(jar_file.read_bytes()).hexdigest()}}],
        }
        return {'id': version_id, 'status': 'draft'}
    def fake_get(url, token=None):
        assert token == 'private-token'
        version_id = url.rsplit('/', 1)[-1]
        return next(v for v in staged.values() if v['id'] == version_id)
    original_argv = [str(script_path), '--project-root', str(newroot), '--collection', str(collected),
                     '--upload-drafts', '--confirm', '5.4.0']
    with mock.patch.object(mod.sys, 'argv', original_argv), \
         mock.patch.dict(mod.os.environ, {'MODRINTH_TOKEN': 'private-token'}), \
         mock.patch.object(mod, 'remote_versions', return_value={}), \
         mock.patch.object(mod, 'call_json', side_effect=fake_get), \
         mock.patch.object(mod, 'create_version', side_effect=simulate_upload), \
         mock.patch.object(mod.time, 'sleep'), \
         contextlib.redirect_stdout(io.StringIO()) as output:
        assert mod.main() == 0
    assert len(staged) == 48
    assert all(v['status'] == 'draft' for v in staged.values())
    assert 'PRIVATE DRAFT CHECK PASS' in output.getvalue()
    assert output.getvalue().count('[DRAFT SAVED]') == 48
    ledger = json.loads(mod.registry_path(collected).read_text(encoding='utf-8'))
    assert len(ledger['version_ids']) == 48
    assert {v['id'] for v in staged.values()} == set(ledger['version_ids'].values())

    # Re-run after successful upload: read the saved ledger, do not POST again.
    with mock.patch.object(mod.sys, 'argv', original_argv), \
         mock.patch.dict(mod.os.environ, {'MODRINTH_TOKEN': 'private-token'}), \
         mock.patch.object(mod, 'remote_versions', return_value={}), \
         mock.patch.object(mod, 'call_json', side_effect=fake_get), \
         mock.patch.object(mod, 'create_version', side_effect=AssertionError('No duplicate POST')), \
         contextlib.redirect_stdout(io.StringIO()) as second_output:
        assert mod.main() == 0
    assert 'All 48 private drafts already match' in second_output.getvalue()

    # Authenticated private audit must send the token, not rely on public list only.
    received = []
    with mock.patch.object(mod, 'call_json', side_effect=lambda url, token=None: received.append(token) or []):
        mod.remote_versions('aihWl0Yb', 'private-token', target_numbers)
    assert received == ['private-token']

    status_rows[-1]['Sha256'] = '0' * 64
    write_rows()
    try:
        mod.load_local(root, collected)
        raise AssertionError('Digest mismatch must block upload')
    except mod.PublishError as ex:
        assert 'SHA256' in str(ex)
print('KWC_534_CP9_MODRINTH_RECOVERY_PASS: 48 recovered IDs, authenticated GET by ID, no duplicate POST, draft safety, SHA512, atomic ledger')
