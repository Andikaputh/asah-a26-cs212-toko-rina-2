"""Validasi katalog dan trial terpisah dari korpus intent."""
from datetime import datetime
from quality import require, read_jsonl, keyed, check_registry, FIXTURE
from validate import load_json, schema_check


def validate_catalog(data, registry_path, profile='staging', fixture=False):
    require(registry_path is not None, 'Registry sumber katalog wajib tersedia')
    registry = load_json(registry_path)
    sources = check_registry(registry, fixture)
    _, rows = read_jsonl(data)
    pairs = set()
    for row in rows:
        schema_check(row, 'catalog.schema.json')
        pair = (row['product_id'],row['unit'])
        require(pair not in pairs, 'Pasangan produk dan satuan berulang')
        pairs.add(pair)
        provenance = row['provenance']
        require(provenance['source_ref'] in sources, 'Sumber katalog tidak terdaftar')
        source = sources[provenance['source_ref']]
        require(source['source_version'] == row['source_version'], 'Versi sumber katalog berbeda')
        if fixture:
            require(provenance['selling_price_status'] == 'fixture_only' and provenance['permission_status'] == 'fixture_only' and provenance['evidence_ref'] is None, 'Katalog fixture bukan harga atau izin terverifikasi')
        elif profile == 'release':
            require(provenance['selling_price_status'] == 'verified' and provenance['permission_status'] == 'verified' and provenance['evidence_ref'], 'Harga jual atau izin katalog belum terverifikasi')
            require(source['status'] == 'verified' and source['permission_evidence_ref'] and source['permissions']['internal_processing'] is True, 'Izin sumber katalog belum terbukti')
        else:
            require(provenance['selling_price_status'] != 'fixture_only' and provenance['permission_status'] != 'fixture_only', 'Katalog fixture ditolak tanpa --fixture')
    return {'ok':True,'purpose':FIXTURE if fixture else registry['purpose'],'profile':profile,'rows_checked':len(rows),'release_authorized':False}


def timestamp(value):
    parsed = datetime.fromisoformat(value)
    require(parsed.tzinfo is not None, 'Timestamp harus memiliki zona waktu')
    return parsed


def validate_process(data, profile='staging'):
    _, rows = read_jsonl(data)
    for row in rows:
        schema_check(row, 'process-measurement.schema.json')
        if profile == 'release':
            require(row['status'] == 'observed', 'Rencana pending bukan observasi rilis')
        if row['status'] == 'observed':
            require(row['field_match']['matched'] <= row['field_match']['expected'], 'Field cocok melebihi field yang diharapkan')
            start, end = timestamp(row['started_at']), timestamp(row['ended_at'])
            require(end >= start, 'Waktu akhir mendahului awal')
            delta = end - start
            millis = (delta.days*86400+delta.seconds)*1000 + delta.microseconds//1000
            require(row['duration_ms'] == millis, 'Durasi tidak cocok dengan timestamp')
    keyed(rows, 'trial_id', 'Trial proses')
    cells = set()
    for row in rows:
        cell = (row['operator_ref'],row['scenario_id'],row['repetition'],row['method'])
        require(cell not in cells, 'Sel pengukuran operator/skenario/repetisi/metode berulang')
        cells.add(cell)
    return {'ok':True,'purpose':'process_measurement_structure','profile':profile,'rows_checked':len(rows),'observations_checked':sum(r['status']=='observed' for r in rows),'note':'Template pending bukan hasil. Validasi struktur tidak membuktikan observasi dilakukan.'}
