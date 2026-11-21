"""Pemeriksaan lintas baris dan metadata, bukan pipeline model."""
from collections import Counter
import hashlib
from pathlib import Path
import unicodedata
from validate import load_json, parse_json, schema_check
FIXTURE = 'documentation_test_fixture'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def fingerprint(text):
    """NFC, trim, whitespace, casefold. Negasi, angka, tanda baca tetap ada."""
    return ' '.join(unicodedata.normalize('NFC', text).split()).casefold()


def sha_text(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def read_jsonl(path):
    raw = Path(path).read_bytes()
    lines = raw.decode('utf-8').splitlines()
    require(bool(lines), 'Korpus kosong')
    rows = []
    for n, line in enumerate(lines, 1):
        require(bool(line.strip()), f'Baris kosong pada {n}')
        try:
            rows.append(parse_json(line))
        except ValueError as exc:
            raise ValueError(f'JSON tidak sah pada baris {n}') from exc
    return raw, rows


def keyed(rows, key, context):
    result = {}
    for row in rows:
        require(row[key] not in result, context + ': pengenal berulang')
        result[row[key]] = row
    return result


def check_registry(registry, fixture):
    schema_check(registry, 'source-registry.schema.json')
    if fixture:
        require(registry['purpose'] == FIXTURE, 'Mode fixture memerlukan marker fixture')
        require(not registry['reviews'], 'Fixture tidak boleh mengklaim review manusia')
        for source in registry['sources']:
            require(source['status'] == 'fixture_only', 'Status sumber fixture harus fixture_only')
            require(all(v is None for v in source['permissions'].values()), 'Izin fixture harus null')
            require(source['permission_evidence_ref'] is None, 'Fixture bukan bukti izin')
    else:
        require(registry['purpose'] != FIXTURE, 'Registry fixture ditolak tanpa --fixture')
        require(all(s['status'] != 'fixture_only' for s in registry['sources']), 'Status fixture ditolak')
    sources = keyed(registry['sources'], 'source_ref', 'Registry sumber')
    for source in sources.values():
        for parent in source['parent_refs']:
            require(parent in sources and parent != source['source_ref'], 'Induk lineage hilang atau menunjuk diri sendiri')
    return sources


def check_manifest(rows, raw, manifest, registry, fixture):
    require(manifest is not None, 'Rilis memerlukan manifest')
    schema_check(manifest, 'split-manifest.schema.json')
    require(manifest['dataset_version'] == registry['dataset_version'], 'Versi dataset berbeda')
    require(manifest['corpus_sha256'] == hashlib.sha256(raw).hexdigest(), 'Checksum korpus berbeda')
    expected = {r['sample_id']: {k:r[k] for k in ['sample_id','group_id','split']} for r in rows}
    actual = keyed(manifest['assignments'], 'sample_id', 'Assignment manifest')
    require(actual == expected, 'Assignment manifest tidak sama persis dengan korpus')
    if fixture:
        require(manifest['purpose'] == FIXTURE and manifest['status'] == FIXTURE, 'Marker manifest fixture hilang')
        require(manifest['frozen_at'] is None and manifest['actual_counts'] is None, 'Fixture bukan freeze atau hitungan dataset aktual')
        review = manifest['grouping_review']
        require(review['status'] == 'fixture_only' and review['reviewer_ref'] is None and review['evidence_ref'] is None, 'Fixture bukan review manusia')
    else:
        require(manifest['purpose'] == 'dataset_release' and manifest['status'] == 'frozen', 'Manifest rilis belum beku')
        require(bool(manifest['frozen_at']), 'Tanggal freeze aktual diperlukan')
        review = manifest['grouping_review']
        require(review['status'] == 'verified' and review['reviewer_ref'] and review['evidence_ref'], 'Review grup dan near-duplicate belum dibuktikan')
        counts = Counter(r['split'] for r in rows)
        require(manifest['actual_counts'] == {s:counts[s] for s in ['train','validation','test']}, 'Hitungan aktual tidak konsisten')
        require(bool(manifest['deviations']), 'Catatan rasio dan coverage diperlukan')


def validate_intent(data, registry_path, profile='staging', manifest_path=None, fixture=False):
    require(registry_path is not None, 'Registry sumber wajib tersedia')
    registry = load_json(registry_path)
    sources = check_registry(registry, fixture)
    raw, rows = read_jsonl(data)
    for row in rows:
        schema_check(row, 'intent-' + profile + '.schema.json')
    keyed(rows, 'sample_id', 'Korpus')
    reviews = keyed(registry['reviews'], 'sample_id', 'Review')
    groups, fingerprints, source_groups = {}, {}, {}
    for row in rows:
        require(row['source_ref'] in sources, 'source_ref tidak ada di registry')
        source = sources[row['source_ref']]
        require(source['source_type'] == row['source_type'], 'Jenis sumber tidak konsisten')
        if row['group_id'] is not None:
            require(row['group_id'] in source['group_ids'], 'Grup tidak terdaftar pada sumber')
        if profile != 'release':
            continue
        require(row['split'] in source['allowed_splits'], 'Split tidak diizinkan oleh sumber')
        group, split = row['group_id'], row['split']
        require(group not in groups or groups[group] == split, 'Grup melintasi split')
        groups[group] = split
        source_groups.setdefault(row['source_ref'], set()).add(group)
        fp = fingerprint(row['text'])
        if fp in fingerprints:
            previous = fingerprints[fp]
            require(previous['label'] == row['label'], 'Exact duplicate berlabel konflik, perlu adjudikasi')
            require(previous['split'] == split, 'Exact duplicate melintasi split')
            require(previous['group_id'] == group, 'Exact duplicate harus satu grup')
        fingerprints[fp] = row
        if not fixture:
            permissions = source['permissions']
            scope = 'training' if split == 'train' else 'evaluation'
            require(permissions['internal_processing'] is True and permissions[scope] is True, 'Izin penggunaan belum tersedia atau ditolak')
            require(source['status'] == 'verified' and source['permission_evidence_ref'], 'Bukti izin sumber belum terverifikasi')
            require(row['source_type'] != 'synthetic' or source['creation_method'], 'Metode pembuatan sintetis belum dicatat')
            require(row['sample_id'] in reviews, 'Bukti review label belum tersedia')
            review = reviews[row['sample_id']]
            require(all(review[k] == row[k] for k in ['label','group_id','source_ref']), 'Bukti review tidak cocok')
            require(review['text_sha256'] == sha_text(row['text']), 'Review tidak cocok dengan teks versi ini')
    if profile == 'release':
        require(fixture or registry['purpose'] == 'dataset_release', 'Registry bukan untuk rilis dataset')
        adjacency = {ref:set(s['parent_refs']) for ref,s in sources.items()}
        for ref, parents in list(adjacency.items()):
            for parent in list(parents):
                adjacency[parent].add(ref)
        seen = set()
        for ref in sources:
            if ref in seen:
                continue
            stack, component = [ref], set()
            linked = bool(adjacency[ref])
            while stack:
                node = stack.pop()
                if node in component:
                    continue
                component.add(node)
                stack.extend(adjacency[node] - component)
            seen.update(component)
            if linked:
                used = set().union(*(source_groups.get(x,set()) for x in component))
                require(len(used) <= 1, 'Keluarga lineage terkait harus digabung ke satu grup')
        manifest = load_json(manifest_path) if manifest_path else None
        check_manifest(rows, raw, manifest, registry, fixture)
    return {'ok':True, 'purpose':FIXTURE if fixture else registry['purpose'], 'profile':profile, 'rows_checked':len(rows), 'release_authorized':False, 'note':'Lulus struktur bukan bukti izin atau approval manusia; tidak ada data yang di-split atau model dilatih.'}
