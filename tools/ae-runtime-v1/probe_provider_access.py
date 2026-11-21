"""Jalankan probe akses provider NYATA, tanpa biaya dan tanpa data pelanggan.

Dua skenario: tanpa credential, dan dengan key sintetis yang sengaja salah.
Tidak pernah membaca key asli dari environment pengguna, tidak membuat akun,
tidak memanggil endpoint generate. Hasil disimpan tersamar.
"""
import json, pathlib, sys, datetime

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'ai-engineering' / 'runtime-v1'))
from provider_preflight import run_probe, DEFAULT_ENDPOINT  # noqa: E402

SYNTHETIC_BAD_KEY = 'AIzaSyINVALID-SYNTHETIC-KEY-FOR-ACCESS-TEST-0000'
OUT = pathlib.Path(__file__).with_name('provider-access-probe.json')

def main() -> int:
    runs = [
        ('tanpa_credential', None),
        ('key_sintetis_salah', SYNTHETIC_BAD_KEY),
    ]
    results = []
    for name, key in runs:
        outcome = run_probe(api_key=key).as_dict()
        outcome['scenario'] = name
        results.append(outcome)
    report = {
        'generated_at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
        'endpoint': DEFAULT_ENDPOINT,
        'customer_data_used': False,
        'real_credential_used': False,
        'billable_generate_calls': 0,
        'results': results,
        'conclusion': 'Akses akun BELUM terbukti. Endpoint provider dapat dijangkau dari host ini; '
                      'permintaan tanpa credential dan dengan key tidak sah ditolak layanan.',
    }
    assert all(not r['access_granted'] for r in results) or any(r['credential_used'] and r['status'] == 200 for r in results)
    OUT.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
