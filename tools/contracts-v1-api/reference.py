"""Referensi deterministik kontrak saja. Tidak ada server, auth, DB, atau provider."""
from decimal import Decimal, InvalidOperation
import copy
import json
from pathlib import Path


def check_case(case):
    """Evaluasi fixture lokal, bukan transaksi DB atau pemeriksaan identitas nyata."""
    kind, value = case['kind'], case['value']
    if kind == 'schema':
        import yaml
        from jsonschema import Draft202012Validator, FormatChecker
        path = Path(__file__).resolve().parents[2] / 'contracts/v1/api/app.openapi.yaml'
        document = json.loads(json.dumps(yaml.safe_load(path.read_text(encoding='utf-8'))), parse_float=Decimal)
        schema = {'$ref': '#/components/schemas/' + case['schema'], 'components': document['components']}
        instance = json.loads(json.dumps(value), parse_float=Decimal)
        return 'invalid' if list(Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(instance)) else 'valid'
    if kind == 'catalog':
        allowed = {(p['product_id'], p['unit']) for p in case['catalog']}
        return 'valid' if all((p['product_id'], p['unit']) in allowed for p in value) else 'invalid'
    if kind == 'snapshot':
        total = 0
        for item in value['items']:
            milli, amount = price_line(item['quantity'], item['unit_price'])
            if milli != item['quantity_milli'] or amount != item['line_total']:
                return 'invalid'
            total += amount
        return 'valid' if total == value['total'] else 'invalid'
    if kind == 'money':
        return list(price_line(value['quantity'], value['unit_price']))
    if kind == 'legacy':
        return 'needs_review' if value == 'ready_for_review' else value
    if kind == 'idempotency':
        if case['header'] is not None and case['header'] != value['client_request_id']:
            return 'invalid_request'
        if case['creator'] != case['stored_creator'] or value['client_request_id'] != case['previous']['client_request_id']:
            return 'new_scope_expected'
        canonical = []
        for payload in [case['previous'], value]:
            normalized = copy.deepcopy(payload)
            for item in normalized['items']:
                item['quantity_milli'] = price_line(item.pop('quantity'), 0)[0]
            canonical.append(json.dumps(normalized, ensure_ascii=False, sort_keys=True, separators=(',', ':')))
        return 'replay_expected' if canonical[0] == canonical[1] else 'idempotency_conflict'
    raise ValueError('Jenis fixture tidak dikenal: ' + kind)


def price_line(quantity, unit_price):
    """Konversi desimal eksak dan pembulatan half-up IDR, tanpa float money."""
    try:
        q = Decimal(str(quantity))
        if not q.is_finite() or q <= 0 or q > 1000000 or q * 1000 != (q * 1000).to_integral_value():
            raise ValueError('quantity harus positif, maksimum 1000000, presisi 3')
        if type(unit_price) is not int or unit_price < 0:
            raise ValueError('unit_price harus integer IDR nonnegatif')
        milli = int(q * 1000)
        return milli, (unit_price * milli + 500) // 1000
    except InvalidOperation as exc:
        raise ValueError('quantity tidak valid') from exc
