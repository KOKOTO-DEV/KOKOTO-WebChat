#!/usr/bin/env python3
"""Safely upload KWC 5.4.0 as 48 private Modrinth draft versions.

Default: read-only public audit. --audit-drafts requires a token and also checks
private drafts. --upload-drafts --confirm 5.4.0 creates only status=draft
versions (never listed/unlisted). Public release requires manual review in
Modrinth. No existing version is modified, deleted, or made public.
"""
from __future__ import annotations

import argparse
import csv
import getpass
import html
import hashlib
import json
import os
from pathlib import Path
import sys
import time
import urllib.error
import urllib.request
import uuid
import zipfile

PRODUCT = '5.4.0'
PROJECT_ID = 'aihWl0Yb'  # Public Modrinth ID for KOKOTO WebChat.
API_ROOT = 'https://api.modrinth.com/v2'
USER_AGENT = 'KOKOTO-WebChat-release-publisher/5.4.0 (https://modrinth.com/plugin/kokoto-webchat)'


class PublishError(Exception):
    pass


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with p.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def resolve_collection(root: Path, override: str | None) -> Path:
    if override:
        directory = Path(override).resolve()
    else:
        base = root / ('collected-' + PRODUCT)
        candidates = sorted((p for p in base.iterdir() if p.is_dir() and (p / 'STATUS.csv').is_file()),
                            key=lambda x: x.name, reverse=True) if base.is_dir() else []
        if not candidates:
            raise PublishError('No collected-5.4.0/*/STATUS.csv found. Run collect-built-jars.bat first.')
        directory = candidates[0]
    if not (directory / 'STATUS.csv').is_file():
        raise PublishError(f'Collection STATUS.csv does not exist: {directory}')
    return directory


def load_local(root: Path, collected: Path) -> list[dict]:
    matrix_path = root / 'distribution' / 'modrinth' / 'UPLOAD_MATRIX_5.4.0.json'
    matrix = json.loads(matrix_path.read_text(encoding='utf-8'))
    versions = matrix['versions']
    if matrix.get('count') != 48 or len(versions) != 48:
        raise PublishError('Upload matrix must contain exactly 48 version records.')
    if len({v['version_number'] for v in versions}) != 48:
        raise PublishError('Duplicate Modrinth version_number in matrix.')
    with (collected / 'STATUS.csv').open('r', encoding='utf-8-sig', newline='') as f:
        statuses = list(csv.DictReader(f))
    status_map = {s['FileName']: s for s in statuses}
    if len(statuses) != 48 or len(status_map) != 48:
        raise PublishError('Collection STATUS.csv must have 48 distinct file records.')
    found = []
    for record in versions:
        name = record['primary_file']
        if len(record['files']) != 1 or record['files'][0] != name:
            raise PublishError(f'Only one primary deployable JAR is permitted: {name}')
        s = status_map.get(name)
        if not s or s['Status'] != 'VALIDATED':
            raise PublishError(f'Missing or unvalidated JAR: {name}')
        platform = name.split('-')[3]  # KOKOTO-WebChat-5.4.0-<Platform>-<mc>.jar
        p = collected / 'VALIDATED' / platform / name
        if not p.is_file() or p.is_symlink():
            raise PublishError(f'Validated file missing or symlinked: {p}')
        if p.stat().st_size <= 0 or not zipfile.is_zipfile(p):
            raise PublishError(f'Invalid JAR archive: {name}')
        digest = sha256(p)
        if not s.get('Sha256') or digest.lower() != s['Sha256'].strip().lower():
            raise PublishError(f'SHA256 does not match STATUS.csv: {name}')
        if len(record['game_versions']) != 1 and 'bukkit' not in record['loaders']:
            raise PublishError(f'Modloader version should target exactly one Minecraft version: {name}')
        found.append({'meta': record, 'path': p, 'sha256': digest})
    return found


def call_json(url: str, token: str | None = None) -> dict | list:
    headers = {'User-Agent': USER_AGENT, 'Accept': 'application/json'}
    if token:
        headers['Authorization'] = token
    request = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(request, timeout=35) as reply:
            return json.load(reply)
    except urllib.error.HTTPError as e:
        body = e.read(2000).decode('utf-8', errors='replace')
        raise PublishError(f'Modrinth API HTTP {e.code}: {body}') from e
    except urllib.error.URLError as e:
        raise PublishError(f'Cannot reach Modrinth API: {e.reason}') from e


def remote_versions(project_id: str, token: str | None = None,
                    target_numbers: set[str] | None = None) -> dict[str, dict]:
    """Index only target 5.4.0 versions, not unrelated legacy releases.

    Modrinth permits multiple version objects with an identical version_number.
    Duplicate *target* version numbers with distinct IDs are ambiguous and must
    fail closed. Prior-version collisions (e.g. two 5.3.3 releases) are ignored.
    """
    result = call_json(f'{API_ROOT}/project/{project_id}/version', token=token)
    if not isinstance(result, list):
        raise PublishError('Unexpected Modrinth versions-list response.')
    out = {}
    for v in result:
        if not isinstance(v, dict) or not isinstance(v.get('version_number'), str):
            raise PublishError('Unexpected Modrinth version record.')
        number = v['version_number']
        if target_numbers is not None and number not in target_numbers:
            continue  # Never block 5.4.0 due to old 5.3.3 duplicate numbers.
        if number in out:
            previous = out[number]
            if previous.get('id') and previous.get('id') == v.get('id'):
                continue  # Identical remote entry repeated by API; safe to deduplicate.
            raise PublishError(
                f'Duplicate target version_number: {number} '
                f'(remote IDs {previous.get("id", "unknown")}, {v.get("id", "unknown")}). '
                'Review these 5.4.0 entries manually; no uploads attempted.'
            )
        out[number] = v
    return out


def registry_path(collected: Path) -> Path:
    """Persist newly created IDs alongside the same validated JAR collection."""
    return collected / 'MODRINTH_DRAFT_IDS_5.4.0.json'


def load_version_ids(root: Path, collected: Path, project_id: str, target_numbers: set[str]) -> dict[str, str]:
    """Read known successful POST IDs; never infer draft absence from a version listing.

    An optional imported registry and the collection's atomically saved registry
    preserve successful creation IDs across interrupted upload sessions.
    """
    sources = [root / 'distribution' / 'modrinth' / 'RECOVERED_DRAFT_IDS_5.4.0.json',
               registry_path(collected)]
    out: dict[str, str] = {}
    id_to_number: dict[str, str] = {}
    for path in sources:
        if not path.is_file():
            continue
        data = json.loads(path.read_text(encoding='utf-8-sig'))
        if data.get('project_id') != project_id or data.get('version') != PRODUCT:
            raise PublishError(f'Recovery registry has wrong project/version: {path}')
        mapping = data.get('version_ids')
        if not isinstance(mapping, dict):
            raise PublishError(f'Invalid recovery registry: {path}')
        for number, version_id in mapping.items():
            if number not in target_numbers or not isinstance(version_id, str) or not version_id.isalnum():
                raise PublishError(f'Unexpected version identifier in {path}: {number}={version_id!r}')
            if number in out and out[number] != version_id:
                raise PublishError(f'Conflicting recovery IDs for {number}: {out[number]}, {version_id}')
            if version_id in id_to_number and id_to_number[version_id] != number:
                raise PublishError(f'One version ID maps to multiple versions: {version_id}')
            out[number] = version_id
            id_to_number[version_id] = number
    return out


def save_version_id(collected: Path, project_id: str, number: str, version_id: str,
                    target_numbers: set[str]) -> None:
    """Atomic ledger write immediately after each successful POST."""
    path = registry_path(collected)
    current = {}
    if path.exists():
        payload = json.loads(path.read_text(encoding='utf-8-sig'))
        if payload.get('project_id') != project_id or payload.get('version') != PRODUCT:
            raise PublishError('Existing local version ledger belongs to another project/release.')
        current = payload['version_ids']
    if number not in target_numbers or (number in current and current[number] != version_id):
        raise PublishError(f'Unsafe ledger update for {number}: {version_id}')
    current[number] = version_id
    payload = {'project_id': project_id, 'version': PRODUCT, 'version_ids': current}
    temp = path.with_name(path.name + '.tmp')
    try:
        with temp.open('w', encoding='utf-8', newline='\n') as stream:
            json.dump(payload, stream, ensure_ascii=False, indent=2)
            stream.write('\n')
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, path)
    finally:
        if temp.exists():
            temp.unlink()


def fetch_version_by_id(project_id: str, token: str, number: str, version_id: str) -> dict:
    """The project version listing may omit drafts EVEN WITH a token.

    Query each POST-returned version ID directly. Any API/permission error is a
    hard failure; NEVER interpret it as a missing draft or permission to re-POST.
    """
    v = call_json(f'{API_ROOT}/version/{version_id}', token=token)
    if not isinstance(v, dict) or v.get('id') != version_id or v.get('version_number') != number:
        raise PublishError(f'Recovered ID {version_id} did not resolve to expected {number}; aborting.')
    if v.get('project_id') != project_id:
        raise PublishError(f'Recovered ID {version_id} belongs to a different project; aborting.')
    return v


def check_matching_draft(v: dict, item: dict) -> str | None:
    reason = verify_remote_version(v, item['meta'])
    if reason:
        return reason
    actual = v['files'][0].get('hashes', {}).get('sha512', '')
    expected = hashlib.sha512(item['path'].read_bytes()).hexdigest()
    if not actual or actual.lower() != expected.lower():
        return 'remote JAR SHA-512 differs from validated local JAR'
    return None


def verify_remote_version(v: dict, meta: dict) -> str | None:
    """Return a reason if remote version cannot be treated as a safe private draft."""
    if sorted(v.get('game_versions', [])) != sorted(meta['game_versions']):
        return f'game_versions mismatch: {v.get("game_versions")}'
    if sorted(v.get('loaders', [])) != sorted(meta['loaders']):
        return f'loaders mismatch: {v.get("loaders")}'
    actual = v.get('files', [])
    if len(actual) != 1 or actual[0].get('filename') != meta['primary_file']:
        return f'expected exactly one JAR ({meta["primary_file"]}), found {[f.get("filename") for f in actual]}'
    if not actual[0].get('primary', True):
        return 'the only JAR is not marked primary'
    if v.get('status') != 'draft':
        return f'remote status={v.get("status")}; only private drafts may be reused'
    return None


def multipart_json_and_jar(payload: dict, filename: str, file_data: bytes) -> tuple[bytes, str]:
    boundary = 'kwc-' + uuid.uuid4().hex
    b = boundary.encode('ascii')
    segments = []
    segments.extend([
        b'--' + b + b'\r\n',
        b'Content-Disposition: form-data; name="data"\r\n',
        b'Content-Type: application/json\r\n\r\n',
        json.dumps(payload, ensure_ascii=False).encode('utf-8'),
        b'\r\n',
        b'--' + b + b'\r\n',
        b'Content-Disposition: form-data; name="jar"; filename="' + filename.encode('ascii') + b'"\r\n',
        b'Content-Type: application/java-archive\r\n\r\n',
        file_data, b'\r\n', b'--' + b + b'--\r\n',
    ])
    return b''.join(segments), f'multipart/form-data; boundary={boundary}'


def create_version(project_id: str, token: str, meta: dict, jar: Path, notes: str) -> dict:
    body = {
        'project_id': project_id,
        'name': meta['name'],
        'version_number': meta['version_number'],
        'version_type': meta['version_type'],
        'game_versions': meta['game_versions'],
        'loaders': meta['loaders'],
        'featured': False,  # REQUIRED by Modrinth API v2 Create Version; never feature automatically.
        'dependencies': [],
        'environment': 'dedicated_server_only',
        'status': 'draft',  # SECURITY: never automatically publish a release
        'changelog': notes,
        'file_parts': ['jar'],
        'primary_file': 'jar',
    }
    # Fail before any network upload if the API's required Create Version
    # fields are omitted. Keep every release private regardless of metadata.
    required_fields = (
        'project_id', 'name', 'version_number', 'game_versions',
        'version_type', 'loaders', 'featured', 'dependencies', 'file_parts',
    )
    missing_fields = [key for key in required_fields if key not in body]
    if missing_fields:
        raise PublishError(f'Modrinth create-version payload missing: {missing_fields}')
    if body['featured'] is not False or body.get('status') != 'draft':
        raise PublishError('Unsafe Modrinth payload: featured must be false and status must be draft.')
    content, content_type = multipart_json_and_jar(body, jar.name, jar.read_bytes())
    headers = {
        'User-Agent': USER_AGENT,
        'Authorization': token,
        'Content-Type': content_type,
        'Accept': 'application/json',
    }
    req = urllib.request.Request(f'{API_ROOT}/version', data=content, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=120) as reply:
            result = json.load(reply)
    except urllib.error.HTTPError as e:
        details = e.read(3000).decode('utf-8', errors='replace')
        raise PublishError(f'Upload HTTP {e.code}: {details}') from e
    except urllib.error.URLError as e:
        raise PublishError(f'Upload uncertain (network error); re-audit remote before retrying: {e.reason}') from e
    if not isinstance(result, dict) or not result.get('id'):
        raise PublishError(f'Unexpected upload reply for {meta["version_number"]}; check remote before retry.')
    if result.get('status') != 'draft':
        raise PublishError(f'PRIVACY CHECK FAILED for {meta["version_number"]}: server returned status={result.get("status")!r}. Check Modrinth immediately.')
    return result


def save_draft_review_html(collected: Path, records: list[tuple[dict, dict]]) -> Path:
    """Create a local, offline-readable review from authenticated, validated drafts.

    No Modrinth URLs are embedded because draft web links can return HTTP 404.
    This report is informational only and contains no publishing controls/tokens.
    """
    if len(records) != 48:
        raise PublishError(f'Review needs 48 verified draft entries; found {len(records)}.')
    names = set()
    cards = []
    counts = {'bukkit': 0, 'fabric': 0, 'neoforge': 0, 'forge': 0}
    esc = lambda value: html.escape(str(value if value is not None else ''), quote=True)
    for item, version in records:
        meta = item['meta']
        number = meta['version_number']
        if number in names or version.get('version_number') != number or version.get('status') != 'draft':
            raise PublishError(f'Non-draft or duplicate review record: {number}')
        reason = check_matching_draft(version, item)
        if reason:
            raise PublishError(f'Review cannot include unverified record {number}: {reason}')
        names.add(number)
        loader = meta['loaders'][0].lower()
        if loader not in counts:
            raise PublishError(f'Unexpected loader in review: {loader}')
        counts[loader] += 1
        remote_file = version['files'][0]
        size = remote_file.get('size', '')
        sha512 = remote_file.get('hashes', {}).get('sha512', '')
        games = ', '.join(version.get('game_versions', []))
        details = (f'<dl><dt>Version ID</dt><dd><code>{esc(version.get("id"))}</code></dd>'
                   f'<dt>상태</dt><dd><code>draft</code> (비공개)</dd>'
                   f'<dt>릴리스 채널</dt><dd>{esc(version.get("version_type"))}</dd>'
                   f'<dt>원격 파일 크기</dt><dd>{esc(size)} bytes</dd>'
                   f'<dt>원격 SHA-512</dt><dd><code class="hash">{esc(sha512)}</code></dd>'
                   f'<dt>로컬 SHA-256</dt><dd><code class="hash">{esc(item["sha256"])}</code></dd></dl>'
                   f'<h4>변경 로그</h4><pre>{esc(version.get("changelog") or "(비어 있음)")}</pre>')
        cards.append(f'<article class="entry"><details><summary>'
                     f'<span class="loader">{esc(loader)}</span> '
                     f'<b>{esc(number)}</b> <span class="game">{esc(games)}</span> '
                     f'<span class="file">{esc(remote_file["filename"])}</span>'
                     f'</summary>{details}</details></article>')
    if counts != {'bukkit': 1, 'fabric': 17, 'neoforge': 13, 'forge': 17}:
        raise PublishError(f'Unexpected review loader distribution: {counts}')
    content = f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>KWC 5.4.0 | Modrinth 비공개 초안 검토</title>
<style>
:root {{ color-scheme: light dark; font-family: system-ui, sans-serif; }}
body {{ max-width: 1100px; padding: 20px; margin: auto; line-height: 1.5; }}
h1 {{ margin-bottom: 4px; }} .sub {{ opacity: .75; }}
.metrics {{ display:flex; flex-wrap:wrap; gap:12px; margin:16px 0 24px; }}
.metric {{ border:1px solid #9997; border-radius:8px; padding:10px 16px; min-width:130px; }}
.metric b {{ font-size:1.6rem; display:block; }}
.entry {{ border:1px solid #9995; border-radius:8px; margin:7px 0; }}
.entry summary {{ padding:12px; cursor:pointer; display:flex; flex-wrap:wrap; align-items:center; gap:7px 16px; }}
.entry details[open] summary {{ border-bottom:1px solid #9995; }}
.loader {{ min-width: 78px; text-transform:uppercase; font-size:.75rem; font-weight:700; letter-spacing:.05em; }}
.game {{ opacity:.75; }} .file {{ font-size:.86rem; word-break:break-all; }}
dl {{ display:grid; grid-template-columns:max-content minmax(0,1fr); gap:6px 15px; padding:12px; }}
dt {{ font-weight:600; }} dd {{ margin:0; overflow-wrap:anywhere; }}
pre {{ white-space:pre-wrap; word-break:break-word; border:1px solid #9993; padding:12px; border-radius:6px; max-height:300px; overflow:auto; }}
h4 {{ margin-left:12px; }} code.hash {{ font-size:.79rem; }}
</style></head><body>
<h1>KOKOTO WebChat 5.4.0 — 비공개 초안 검토</h1>
<p class="sub">Modrinth 인증 API로 확인한 48개 릴리스의 로컬 보고서입니다. 개별 항목을 눌러 상세 정보를 열 수 있습니다.</p>
<p><strong>안전 상태:</strong> 모든 항목은 <code>draft</code>입니다. 이 파일은 공개·수정·삭제 기능이 없으며 API 토큰도 포함하지 않습니다.</p>
<div class="metrics"><div class="metric"><b>48/48</b>검증된 Draft</div>
<div class="metric"><b>1</b>Bukkit</div><div class="metric"><b>17</b>Fabric</div>
<div class="metric"><b>13</b>NeoForge</div><div class="metric"><b>17</b>Forge</div></div>
<p>Modrinth 알림의 버전 링크가 404이더라도 이 보고서에서 초안에 저장된 데이터는 검토할 수 있습니다.
상태를 unlisted/listed로 전환하지 않습니다. Ctrl+F로 게임 버전 또는 파일명을 검색하세요.</p>
<h2>버전별 상세 정보</h2>
{''.join(cards)}
<footer><p class="sub">본 문서는 검토 전용입니다. 최종 공개는 별도 수동 승인으로 수행해야 합니다.</p></footer>
</body></html>"""
    target = collected / 'MODRINTH_DRAFT_REVIEW_5.4.0.html'
    temp = target.with_suffix('.html.tmp')
    temp.write_text(content, encoding='utf-8')
    os.replace(temp, target)
    return target


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--project-root', type=Path, default=Path(__file__).resolve().parents[1])
    ap.add_argument('--collection', help='Specific collected-5.4.0/<timestamp> directory (default: newest)')
    ap.add_argument('--project-id', default=PROJECT_ID)
    ap.add_argument('--offline', action='store_true', help='Only audit local JARs and matrix; do not access Modrinth')
    ap.add_argument('--upload-drafts', action='store_true', help='Upload missing versions as PRIVATE drafts only')
    ap.add_argument('--audit-drafts', action='store_true', help='Authenticate and audit existing private drafts (no uploads)')
    ap.add_argument('--review-drafts', action='store_true', help='Verify 48 private drafts and generate an offline HTML review (never uploads or publishes)')
    ap.add_argument('--publish', action='store_true', help='DISABLED public-publishing flag: no public publishing is supported')
    ap.add_argument('--confirm', help='Must equal 5.4.0 when using --upload-drafts')
    args = ap.parse_args()
    if args.publish:
        raise PublishError('Legacy --publish is disabled to prevent accidental public releases. Use --upload-drafts --confirm 5.4.0. This ONLY creates private drafts.')
    if args.offline and (args.upload_drafts or args.audit_drafts or args.review_drafts):
        raise PublishError('--offline cannot be combined with --upload-drafts or --audit-drafts.')
    if sum((args.upload_drafts, args.audit_drafts, args.review_drafts)) > 1:
        raise PublishError('Select only one of --audit-drafts, --review-drafts, or --upload-drafts.')
    if args.upload_drafts and args.confirm != PRODUCT:
        raise PublishError('Private upload requires --upload-drafts --confirm 5.4.0.')
    root = args.project_root.resolve()
    collection = resolve_collection(root, args.collection)
    prepared = load_local(root, collection)
    print(f'[KWC Modrinth] Verified {len(prepared)}/48 JARs (STATUS.csv + SHA-256 + JAR check)')
    print(f'[KWC Modrinth] Source: {collection}')
    token = None
    if args.upload_drafts or args.audit_drafts or args.review_drafts:
        token = os.environ.get('MODRINTH_TOKEN', '').strip()
        if not token and sys.stdin.isatty():
            token = getpass.getpass('Modrinth API token (hidden input): ').strip()
        if not token:
            raise PublishError('An API token with permission to read/create versions is required for private drafts.')
    target_numbers = {item['meta']['version_number'] for item in prepared}
    existing = {} if args.offline else remote_versions(args.project_id, token, target_numbers)
    known_ids = load_version_ids(root, collection, args.project_id, target_numbers)
    proposed, already = [], []
    reviewed_records = []
    conflicts = []
    if token and known_ids:
        print(f'[KWC Modrinth] Found {len(known_ids)} recovered draft IDs. Checking each /version/<id> with authentication.')
    for item in prepared:
        meta = item['meta']
        number = meta['version_number']
        version_id = known_ids.get(number) if token else None
        remote = fetch_version_by_id(args.project_id, token, number, version_id) if version_id else existing.get(number)
        public_entry = existing.get(number)
        conflict = None
        if version_id and public_entry and public_entry.get('id') != version_id:
            conflict = f'A different version also uses this number: {public_entry.get("id")}'
        if remote and not conflict:
            conflict = check_matching_draft(remote, item)
        if conflict:
            conflicts.append(f'{number}: {conflict}')
        elif remote:
            already.append(item)
            if args.review_drafts:
                reviewed_records.append((item, remote))
        else:
            proposed.append(item)
        state = 'CONFLICT' if conflict else 'DRAFT' if remote else 'LOCAL' if args.offline else 'PENDING'
        print(f'[{state:<8}] {number:<34} {meta["primary_file"]}' +
              (f' id={version_id}' if version_id else ''))
    print(f'[KWC Modrinth] verified-drafts={len(already)}, missing={len(proposed)}, conflicts={len(conflicts)}, total={len(prepared)}')
    if conflicts:
        raise PublishError('Existing Modrinth versions need manual review; no uploads attempted:\n' + '\n'.join(conflicts))
    if args.offline:
        print('[KWC Modrinth] Offline check complete. No network access or uploads.')
        return 0
    if not args.upload_drafts:
        if token:
            if proposed:
                raise PublishError(f'Authenticated audit could not verify {len(proposed)} draft(s). '
                                   'Do not re-upload without investigating; no changes made.')
            print('[KWC Modrinth] AUTHENTICATED DRAFT AUDIT COMPLETE. Nothing uploaded or modified.')
            if args.review_drafts:
                path = save_draft_review_html(collection, reviewed_records)
                print(f'[KWC Modrinth] REVIEW REPORT: {path}')
                print('[KWC Modrinth] Open the HTML in a browser. No files uploaded, statuses changed, or public releases created.')
        else:
            print('[KWC Modrinth] PUBLIC-ONLY READ-ONLY AUDIT. Private drafts may be omitted by API.')
            print('[KWC Modrinth] For accurate private audit, rerun with --audit-drafts.')
        print('[KWC Modrinth] To upload privately: --upload-drafts --confirm 5.4.0 (never publishes).')
        return 0
    if not proposed:
        print('[KWC Modrinth] All 48 private drafts already match. Nothing uploaded or published.')
        return 0
    notes_path = root / 'distribution' / 'modrinth' / 'RELEASE_NOTES_5.4.0.md'
    notes = notes_path.read_text(encoding='utf-8') if notes_path.exists() else 'KOKOTO WebChat 5.4.0.'
    print('[KWC Modrinth] UPLOAD MODE: PRIVATE DRAFT ONLY. No public publication capability.')
    for index, item in enumerate(proposed, 1):
        meta = item['meta']
        print(f'[UPLOAD PRIVATE DRAFT {index}/{len(proposed)}] {meta["version_number"]} ...', flush=True)
        try:
            result = create_version(args.project_id, token, meta, item['path'], notes)
        except PublishError:
            print('[KWC Modrinth] STOP. Existing successful entries are preserved. Rerun audit before retry.', file=sys.stderr)
            raise
        # A successful POST returns a unique version ID even if project list
        # queries exclude private drafts. Persist it BEFORE another upload.
        known_ids[meta['version_number']] = result['id']
        try:
            save_version_id(collection, args.project_id, meta['version_number'],
                            result['id'], target_numbers)
        except Exception as err:
            raise PublishError(f'DRAFT CREATED id={result["id"]} but ledger save failed. '
                               f'DO NOT RETRY UPLOAD. Save this ID manually: {err}') from err
        print(f'[DRAFT SAVED] {meta["version_number"]} id={result["id"]}', flush=True)
        time.sleep(0.5)
    issues = []
    for item in prepared:
        meta = item['meta']
        number = meta['version_number']
        version_id = known_ids.get(number)
        if not version_id:
            issues.append(number + ' missing known draft ID; do not retry upload')
            continue
        remote = fetch_version_by_id(args.project_id, token, number, version_id)
        reason = check_matching_draft(remote, item)
        if reason:
            issues.append(number + ': ' + reason)
    if issues:
        raise PublishError('Post-upload private draft verification failed:\n' + '\n'.join(issues))
    print('[KWC Modrinth] PRIVATE DRAFT CHECK PASS: 48 versions, one matching JAR per version.')
    print('[KWC Modrinth] NOT PUBLIC. Review and manually switch each version to Listed on Modrinth when approved.')
    print('[KWC Modrinth] Note: older 5.3.3 multi-file release was not modified.')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (PublishError, OSError, ValueError, KeyError, json.JSONDecodeError) as err:
        print(f'[KWC Modrinth] ERROR: {err}', file=sys.stderr)
        sys.exit(1)
