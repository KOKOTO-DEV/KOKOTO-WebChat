#!/usr/bin/env python3
"""Offline regression test for private Modrinth version creation (no network)."""
from __future__ import annotations
import importlib.util
import io
import json
from pathlib import Path
import tempfile
from unittest.mock import patch
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
spec = importlib.util.spec_from_file_location('kwc_modrinth_publisher', HERE / 'publish-modrinth-5.4.0.py')
publisher = importlib.util.module_from_spec(spec)
assert spec.loader is not None
spec.loader.exec_module(publisher)

required = {
    'project_id', 'name', 'version_number', 'game_versions', 'version_type',
    'loaders', 'featured', 'dependencies', 'file_parts',
}
versions = json.loads((ROOT / 'distribution/modrinth/UPLOAD_MATRIX_5.4.0.json').read_text(encoding='utf-8'))['versions']
assert len(versions) == 48
calls = []

class Response:
    def __init__(self, obj):
        self.payload = io.BytesIO(json.dumps(obj).encode('utf-8'))
    def __enter__(self): return self
    def __exit__(self, *args): return False
    def read(self, *args): return self.payload.read(*args)


def urlopen_mock(request, timeout):
    assert request.full_url == 'https://api.modrinth.com/v2/version'
    assert request.get_method() == 'POST'
    assert request.get_header('Content-type').startswith('multipart/form-data; boundary=')
    assert request.get_header('Authorization') == 'OFFLINE_TEST_TOKEN'
    body = request.data
    start = body.index(b'\r\n\r\n') + 4
    end = body.index(b'\r\n--', start)
    metadata = json.loads(body[start:end].decode('utf-8'))
    assert required.issubset(metadata)
    assert isinstance(metadata['featured'], bool) and metadata['featured'] is False
    assert metadata['status'] == 'draft'
    assert metadata['file_parts'] == ['jar']
    assert metadata['primary_file'] == 'jar'
    assert metadata['dependencies'] == []
    assert len(metadata['game_versions']) >= 1
    assert len(metadata['loaders']) >= 1
    assert b'Content-Disposition: form-data; name="jar"; filename="' in body
    calls.append(metadata)
    return Response({'id': str(len(calls)), 'status': 'draft'})

with tempfile.TemporaryDirectory() as td:
    f = Path(td) / 'dummy.jar'
    with zipfile.ZipFile(f, 'w') as z:
        z.writestr('META-INF/MANIFEST.MF', 'Manifest-Version: 1.0\n')
    with patch.object(publisher.urllib.request, 'urlopen', side_effect=urlopen_mock):
        for v in versions:
            result = publisher.create_version(publisher.PROJECT_ID, 'OFFLINE_TEST_TOKEN', v, f, 'offline test')
            assert result['status'] == 'draft'
assert len(calls) == 48
assert {x['version_number'] for x in calls} == {x['version_number'] for x in versions}

# The live API response must never be silently accepted as public.
with tempfile.TemporaryDirectory() as td:
    f = Path(td) / 'dummy.jar'
    f.write_bytes(b'zip-test-content')
    with patch.object(publisher.urllib.request, 'urlopen', return_value=Response({'id': 'bad', 'status': 'listed'})):
        try:
            publisher.create_version(publisher.PROJECT_ID, 'OFFLINE_TEST_TOKEN', versions[0], f, 'test')
        except publisher.PublishError as e:
            assert 'PRIVACY CHECK FAILED' in str(e)
        else:
            raise AssertionError('Non-draft response was not rejected')

print('PASS: 48/48 Modrinth v2 multipart Create Version payloads include featured=false + status=draft')
print('PASS: real network calls = 0; remote listed response is rejected')
