"""Bangun dokumen kontrak, tidak menjalankan aplikasi atau provider."""
import copy
import json
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'contracts/v1/api'
DECISIONS = json.loads((ROOT / 'contracts/v1/Keputusan_Teknis_v1.json').read_text(encoding='utf-8'))
OUT.mkdir(parents=True, exist_ok=True)
UUID = {'type': 'string', 'format': 'uuid'}
TEXT = {'type': 'string', 'minLength': 1, 'maxLength': 1000, 'pattern': r'\S'}
ID = {'type': 'string', 'minLength': 1, 'maxLength': 128}
QTY = {'type': 'number', 'exclusiveMinimum': 0, 'maximum': 1000000, 'multipleOf': 0.001, 'description': 'Desimal eksak maksimum 3 tempat. Server mengonversi ke quantity_milli integer, tidak menghitung uang dengan float.'}
MONEY = {'type': 'integer', 'minimum': 0, 'maximum': 9007199254740991, 'description': 'Integer IDR <= Number.MAX_SAFE_INTEGER untuk wire JSON, dipilih server dari katalog. Perhitungan antara memakai BigInt; tolak hasil akhir melampaui batas, jangan dibulatkan.'}


def obj(props, required=None):
    return {'type': 'object', 'additionalProperties': False, 'properties': props, 'required': list(props) if required is None else required}


def ref(name):
    return {'$ref': '#/components/schemas/' + name}


def array(item, maximum=None):
    result = {'type': 'array', 'items': item}
    if maximum is not None:
        result['maxItems'] = maximum
    return result


schemas = {}
schemas['OrderItemInput'] = obj({'product_id': ID, 'quantity': QTY, 'unit': ID})
schemas['OrderCreate'] = obj({'client_request_id': UUID, 'customer_alias': TEXT, 'delivery_required': {'type': 'boolean'}, 'address': TEXT, 'items': {**array(ref('OrderItemInput'), 20), 'minItems': 1}}, ['client_request_id', 'customer_alias', 'delivery_required', 'items'])
schemas['OrderCreate']['allOf'] = [{'if': {'properties': {'delivery_required': {'const': True}}, 'required': ['delivery_required']}, 'then': {'required': ['address']}}]
schemas['LoginRequest'] = obj({'username': {'type': 'string', 'minLength': 1, 'maxLength': 128}, 'password': {'type': 'string', 'minLength': 1, 'maxLength': 1000, 'writeOnly': True}})
schemas['User'] = obj({'user_id': ID, 'role': {'type': 'string', 'enum': DECISIONS['roles']}})
schemas['Session'] = obj({'access_token': {'type': 'string', 'minLength': 43, 'description': 'Opaque random 256-bit token, bukan JWT. Server hanya menyimpan SHA-256 hash.'}, 'token_type': {'const': 'Bearer'}, 'expires_in': {'const': 28800}, 'user': ref('User')})
schemas['SessionDeleted'] = obj({'revoked': {'const': True}})
schemas['Health'] = obj({'status': {'type': 'string', 'enum': ['ok', 'degraded']}, 'service': {'type': 'string', 'enum': ['fs', 'ai']}, 'version': {'const': '1.0.0'}})
schemas['Product'] = obj({'product_id': ID, 'name': TEXT, 'unit': ID, 'unit_price': MONEY, 'source_version': ID, 'provenance': TEXT})
schemas['CatalogEntryForAI'] = obj({'product_id': ID, 'name': TEXT, 'unit': ID})
schemas['OrderItemSnapshot'] = obj({'product_id': ID, 'name': TEXT, 'unit': ID, 'quantity': QTY, 'quantity_milli': {'type': 'integer', 'minimum': 1, 'maximum': 1000000000}, 'unit_price': MONEY, 'line_total': MONEY, 'source_version': ID, 'provenance': TEXT})
schemas['Order'] = obj({'order_id': ID, 'client_request_id': UUID, 'creator_user_id': ID, 'customer_alias': TEXT, 'delivery_required': {'type': 'boolean'}, 'address': {'type': ['string', 'null'], 'maxLength': 1000}, 'items': {**array(ref('OrderItemSnapshot'), 20), 'minItems': 1}, 'total': MONEY, 'status': {'type': 'string', 'enum': DECISIONS['order']['statuses']}, 'created_at': {'type': 'string', 'format': 'date-time'}})
schemas['Order']['allOf'] = [{'if': {'properties': {'delivery_required': {'const': True}}}, 'then': {'properties': {'address': TEXT}}}]
schemas['Receipt'] = obj({'receipt_id': ID, 'order_id': ID, 'issued_at': {'type': 'string', 'format': 'date-time'}, 'order': ref('Order')})
schemas['IntentRequest'] = obj({'text': TEXT})
schemas['DraftRequest'] = obj({'text': TEXT})
schemas['GenerateDraftRequest'] = obj({'text': TEXT, 'catalog': {**array(ref('CatalogEntryForAI'), 1000), 'minItems': 1}})
schemas['Intent'] = obj({'intent': {'type': 'string', 'enum': DECISIONS['ai_contract']['intent_labels']}, 'score_type': {'type': 'string', 'enum': DECISIONS['ai_contract']['score_types']}, 'score': {'type': ['number', 'null']}, 'requires_review': {'type': 'boolean'}, 'model_version': ID})
schemas['Intent']['oneOf'] = [
    {'properties': {'score_type': {'const': 'probability'}, 'score': {'type': 'number', 'minimum': 0, 'maximum': 1}}},
    {'properties': {'score_type': {'const': 'margin'}, 'score': {'type': 'number'}}},
    {'properties': {'score_type': {'const': 'unavailable'}, 'score': {'type': 'null'}}},
]
schemas['Draft'] = obj({'items': array(ref('OrderItemInput'), 20), 'clarifications': array(TEXT, 20), 'draft_status': {'type': 'string', 'enum': DECISIONS['ai_contract']['generator_draft_statuses']}, 'model_version': ID})
schemas['Draft']['allOf'] = [
    {'if': {'properties': {'draft_status': {'const': 'needs_review'}}}, 'then': {'properties': {'items': {'minItems': 1}}}},
    {'if': {'properties': {'draft_status': {'const': 'needs_clarification'}}}, 'then': {'properties': {'clarifications': {'minItems': 1}}}},
    {'if': {'properties': {'draft_status': {'const': 'rejected'}}}, 'then': {'properties': {'items': {'maxItems': 0}}}},
]
schemas['ProcessMeasurement'] = obj({'scenario_id': ID, 'repetition': {'type': 'integer', 'minimum': 1}, 'method': {'enum': ['old', 'new']}, 'duration_ms': {'type': 'integer', 'minimum': 0}, 'reentry_count': {'type': 'integer', 'minimum': 0}, 'field_match': {'type': 'boolean'}, 'errors': array(TEXT), 'provenance': TEXT, 'measured_at': {'type': 'string', 'format': 'date-time'}})
schemas['ProcessAnalytics'] = obj({'measurements': array(ref('ProcessMeasurement')), 'measurement_scope': {'enum': ['synthetic_controlled_self_test', 'permitted_actual_measurement']}, 'limitations': TEXT})
for kind, member in [('Product', 'products'), ('Order', 'orders')]:
    schemas[kind + 'Page'] = obj({member: array(ref(kind), 100), 'next_cursor': {'type': ['string', 'null']}})
for name in list(schemas):
    schemas[name + 'Response'] = obj({'data': ref(name), 'request_id': UUID})
schemas['Error'] = obj({'request_id': UUID, 'error': obj({'code': {'type': 'string', 'enum': list(DECISIONS['fs_api']['error_codes'].values())}, 'message': TEXT})})

rid = '00000000-0000-4000-8000-000000000001'
cid = '00000000-0000-4000-8000-000000000002'
item = {'product_id': 'synthetic-semen', 'quantity': 1.235, 'unit': 'sak'}
create = {'client_request_id': cid, 'customer_alias': 'SYNTHETIC ONLY pelanggan A', 'delivery_required': False, 'items': [item]}
product = {'product_id': 'synthetic-semen', 'name': 'SYNTHETIC ONLY semen contoh', 'unit': 'sak', 'unit_price': 1000, 'source_version': 'synthetic-v1', 'provenance': 'SYNTHETIC ONLY, bukan harga jual nyata'}
snapshot = {**product, 'quantity': 1.235, 'quantity_milli': 1235, 'line_total': 1235}
order = {**create, 'order_id': 'synthetic-order-1', 'creator_user_id': 'synthetic-user-1', 'address': None, 'items': [snapshot], 'total': 1235, 'status': 'submitted', 'created_at': '2026-11-19T15:30:00Z'}
examples = {
    'LoginRequest': {'username': 'synthetic-user', 'password': 'SYNTHETIC ONLY not a credential'},
    'OrderCreate': create,
    'IntentRequest': {'text': 'SYNTHETIC ONLY saya ingin pesan semen'},
    'DraftRequest': {'text': 'SYNTHETIC ONLY semen 1.235 sak'},
    'GenerateDraftRequest': {'text': 'SYNTHETIC ONLY semen 1.235 sak', 'catalog': [{k: product[k] for k in ['product_id', 'name', 'unit']}]},
    'Session': {'access_token': 'SYNTHETIC_ONLY_NOT_VALID_SESSION_TOKEN_0000000000', 'token_type': 'Bearer', 'expires_in': 28800, 'user': {'user_id': 'synthetic-user-1', 'role': 'petugas'}},
    'SessionDeleted': {'revoked': True},
    'Health': {'status': 'ok', 'service': 'fs', 'version': '1.0.0'},
    'ProductPage': {'products': [product], 'next_cursor': None},
    'OrderPage': {'orders': [order], 'next_cursor': None},
    'Order': order,
    'Receipt': {'receipt_id': 'synthetic-receipt-1', 'order_id': 'synthetic-order-1', 'issued_at': '2026-11-19T15:35:00Z', 'order': {**order, 'status': 'processed'}},
    'Intent': {'intent': 'buat_pesanan', 'score_type': 'margin', 'score': 2.4, 'requires_review': True, 'model_version': 'SYNTHETIC ONLY not measured'},
    'Draft': {'items': [item], 'clarifications': [], 'draft_status': 'needs_review', 'model_version': 'SYNTHETIC ONLY not provider output'},
    'ProcessAnalytics': {'measurements': [], 'measurement_scope': 'synthetic_controlled_self_test', 'limitations': 'SYNTHETIC ONLY contoh struktur kosong, bukan hasil ukur'},
}


def example(value):
    return {'synthetic_only': {'summary': 'SYNTHETIC ONLY', 'description': 'Contoh kontrak buatan. Bukan respons layanan hidup, model, provider, atau database.', 'value': value}}


def response(name, description, value=None):
    return {'description': description, 'content': {'application/json': {'schema': ref(name), 'examples': example(value) if value is not None else {}}}}


def operation(opid, output, roles=None, request=None, status='200', detail='', params=None):
    body = {'operationId': opid, 'summary': opid, 'description': detail or 'Kontrak implementasi v1, bukan handler yang sudah diimplementasikan.', 'tags': ['implementation_contract'], 'security': [] if roles is None else [{'opaque_bearer': []}], 'responses': {status: response(output + 'Response', 'Berhasil sesuai kontrak', {'data': examples[output], 'request_id': rid})}}
    if roles is not None:
        body['x-server-roles'] = roles
    if request:
        body['requestBody'] = {'required': True, 'content': {'application/json': {'schema': ref(request), 'examples': example(examples[request])}}}
    for code, error in DECISIONS['fs_api']['error_codes'].items():
        body['responses'][code] = response('Error', error, {'request_id': rid, 'error': {'code': error, 'message': 'SYNTHETIC ONLY contoh ' + error}})
        body['responses'][code]['content']['application/json']['schema'] = {'allOf': [ref('Error'), {'properties': {'error': {'properties': {'code': {'const': error}}}}}]}
    if params:
        body['parameters'] = params
    return body


allroles = DECISIONS['roles']
page = [{'name': 'cursor', 'in': 'query', 'required': False, 'schema': {'type': 'string', 'minLength': 1, 'maxLength': 1000}}, {'name': 'limit', 'in': 'query', 'required': False, 'schema': {'type': 'integer', 'minimum': 1, 'maximum': 100, 'default': 20}}]
order_param = [{'name': 'order_id', 'in': 'path', 'required': True, 'schema': ID}]
paths = {
    '/auth/sessions': {'post': operation('create_session', 'Session', request='LoginRequest', status='201', detail='Server memverifikasi scrypt salted. Tidak menerima role pilihan klien. Opaque random 256-bit, SHA-256 hash tersimpan, kedaluwarsa 8 jam. Seed hanya opt-in synthetic.')},
    '/auth/sessions/current': {'delete': operation('revoke_current_session', 'SessionDeleted', allroles, detail='Cabut sesi aktif. Pengulangan token yang sudah dicabut menghasilkan 401, bukan sesi baru.')},
    '/health': {'get': operation('get_health', 'Health', detail='Liveness tanpa informasi rahasia; bukan jaminan AI, DB, atau provider siap. 503 jika tidak sehat.')},
    '/products': {'get': operation('list_products', 'ProductPage', allroles, params=page, detail='Katalog product+unit eksplisit. Tidak ada stok tersirat atau konversi unit. Harga jual harus punya provenance sah.')},
    '/orders': {
        'post': operation('create_order', 'Order', allroles, request='OrderCreate', status='201', params=[{'name': 'Idempotency-Key', 'in': 'header', 'required': False, 'schema': UUID, 'description': 'Harus sama persis dengan client_request_id jika diberikan.'}], detail='Server menetapkan ID, creator, harga/snapshot dan total, bukan klien. Validasi pasangan product_id+unit pada katalog saat pembuatan. Address wajib bila delivery_required=true. client_request_id UUID scoped creator terautentikasi. Canonical payload sama mengembalikan order yang sama; payload berbeda 409, mismatch header 400. Simpan key+fingerprint+order secara atomik, termasuk lomba request konkuren. Timeout UI unconfirmed, ulang dengan key sama. Tidak ada pembayaran/mutasi stok.'),
        'get': operation('list_orders', 'OrderPage', allroles, params=page, detail='Petugas hanya milik sendiri, kasir/admin daftar operasional. Urut created_at lalu order_id menurun, cursor opaque keyset. Polling 5 detik hanya saat terlihat, bounded retry tanpa key baru.')},
    '/orders/{order_id}': {'get': operation('get_order', 'Order', allroles, params=order_param, detail='Petugas hanya milik sendiri. Nonexistent atau inaccessible bagi petugas 404 agar ID tidak bocor; kasir/admin akses operasional.')},
    '/orders/{order_id}/receipt': {'post': operation('issue_receipt', 'Receipt', ['kasir', 'admin'], params=order_param, detail='Tanpa body. Satu receipt per persisted order, unique order_id; ulang 200 dengan receipt_id dan issued_at sama. Set status processed atomik. Snapshot order yang sama, bukan katalog terbaru. Tidak ada payment/stock effect.')},
    '/assistant/intent': {'post': operation('assistant_intent', 'Intent', allroles, request='IntentRequest', detail='Hanya teks synthetic/redacted nonpersonal ke AE. Tidak mengirim nama/alamat. Model intent terlatih wajib, 503 jika belum tersedia; margin SVC bukan persentase/probabilitas.')},
    '/assistant/draft': {'post': operation('assistant_draft', 'Draft', allroles, request='DraftRequest', detail='Backend menambahkan katalog sanitized product_id,name,unit ke AE. Tidak kirim nama/alamat/harga. Draft wajib review manusia, bukan order tersimpan. Provider disabled/budget0 default menghasilkan 503. Timeout 15 detik, no automatic retries, 504 saat timeout.')},
    '/analytics/process': {'get': operation('process_analytics', 'ProcessAnalytics', ['admin'], detail='503 jika DS atau pengukuran belum tersedia, jangan mengarang analytics. Hanya durasi/reentry/field_match/errors dengan provenance. Synthetic self-test bukan UMKM UAT atau dampak produksi.')},
}
paths['/orders']['post']['responses']['200'] = response('OrderResponse', 'Replay idempotent order yang telah tersimpan, bukan order baru', {'data': order, 'request_id': rid})
base = {'openapi': '3.1.0', 'jsonSchemaDialect': 'https://json-schema.org/draft/2020-12/schema', 'info': {'title': 'FS API v1 implementation contract', 'version': '1.0.0', 'description': 'Keputusan ketua v1 untuk mulai implementasi 20 November 2026. Bukan server aktif atau persetujuan anggota. Semua examples SYNTHETIC ONLY, bukan respons nyata.'}, 'servers': [{'url': '/api/v1', 'description': 'Prefix kontrak Express, bukan bukti endpoint hidup'}], 'tags': [{'name': 'implementation_contract', 'description': 'Dokumen implementasi, bukan handler'}], 'paths': paths, 'components': {'securitySchemes': {'opaque_bearer': {'type': 'http', 'scheme': 'bearer', 'bearerFormat': 'opaque-256-bit', 'description': 'Server session role lookup, tidak menerima role dari client. Bukan JWT atau role picker.'}}, 'schemas': schemas}, 'x-decision-source': '../Keputusan_Teknis_v1.json', 'x-not-implemented': ['handlers', 'authentication', 'database', 'idempotency runtime', 'model inference', 'provider call'], 'x-no-body-policy': 'Endpoint tanpa requestBody menolak body nonempty dengan 400 invalid_request.', 'x-query-policy': 'Query tidak dikenal ditolak dengan 400 invalid_request. Cursor invalid 400.', 'x-content-policy': 'JSON UTF-8, application/json pada request body; field tak dikenal 422. Body cap 65536 byte, lebih besar 413. JSON malformed 400. FastAPI default detail envelope harus diadaptasi ke Error.', 'x-server-number-policy': 'Uang dihitung integer eksak, quantity dari lexical decimal ke milli, bukan pembulatan IEEE float.'}
base['x-idempotency-canonicalization'] = 'Setelah validasi, serialisasi object dengan key tersortir, UTF-8 tanpa whitespace; quantity dinormalisasi ke quantity_milli. Urutan items dipertahankan, tanpa penggabungan item. address absent dan null berbeda, null request tidak valid; absent tetap absent. String dipertahankan tanpa trim/case folding. Harga/status/role bukan input. Scope creator+client_request_id, fingerprint seluruh payload valid (termasuk key). Duplicate line product+unit boleh, dihitung per baris. Record key dipertahankan selama order disimpan. Replay memakai snapshot lama, tidak repricing katalog.'
base['x-authorization-defaults'] = 'Pembuatan order dan assistant untuk semua role termasuk kasir/admin, creator tetap server. Health/login publik, analytics admin. Default ini melengkapi rincian yang belum ditetapkan tanpa mengubah keputusan frozen.'
ai = copy.deepcopy(base)
ai['info']['title'] = 'AE FastAPI v1 implementation contract'
ai['servers'] = [{'url': '/', 'description': 'Internal AI service root, bukan bukti layanan hidup'}]
ai['paths'] = {
    '/health': {'get': operation('ai_health', 'Health', detail='Liveness internal, tidak mengklaim model terlatih/provider siap.')},
    '/predict-intent': {'post': operation('predict_intent', 'Intent', request='IntentRequest', detail='Tepat 5 label frozen. Probability 0..1 hanya jika model menyediakan estimasi predict_proba yang valid; bukan jaminan kalibrasi empiris dan tidak mewajibkan proyek kalibrasi tambahan. Margin SVC real finite tidak perlu 0..1, unavailable harus null. model_version artefak terlatih nyata, jika tidak ada model 503, bukan prediksi palsu. requires_review boolean wajib, kebijakan threshold dikonfigurasi dan diverifikasi saat training; sementara default konservatif true.')},
    '/generate-draft': {'post': operation('generate_draft', 'Draft', request='GenerateDraftRequest', detail='Input hanya teks synthetic/redacted nonpersonal dan katalog sanitized. Server memverifikasi output pasangan product+unit/quantity. Tidak boleh harga,total,nama,alamat,write order atau auto-confirm. needs_review bukan legacy ready_for_review. Model Gemini gemini-3.8-flash sesuai keputusan, akses akun/key belum diverifikasi. Disabled default, daily budget0, timeout15s,retries0; disabled/unconfigured/budget exhausted 503, timeout504. Penolakan safety/model di_luar_scope menghasilkan rejected dengan items kosong. Tidak ada external call dari validator.')},
}
ai['paths']['/health']['get']['responses']['200']['content']['application/json']['examples'] = example({'data': {'status': 'ok', 'service': 'ai', 'version': '1.0.0'}, 'request_id': rid})
ai['components']['securitySchemes']['service_bearer'] = {'type': 'http', 'scheme': 'bearer', 'bearerFormat': 'service-opaque-256-bit', 'description': 'AI_SERVICE_TOKEN terpisah dari sesi pengguna dan key provider. Server menolak inference jika token tidak dikonfigurasi; token tidak valid 401. Jangan taruh token di frontend.'}
for inference_path in ['/predict-intent', '/generate-draft']:
    ai['paths'][inference_path]['post']['security'] = [{'service_bearer': []}]
ai['x-internal-access'] = 'Finalisasi ketua 19 November sebelum implementasi: inference wajib Authorization Bearer AI_SERVICE_TOKEN, nilai acak256-bit disimpan hanya di backend/AE. Health publik tidak memuat rahasia. Konfigurasi token kosong harus gagal tertutup503, invalid401; tidak memakai sesi pengguna/key Gemini sebagai token service. Implementasi dan pengujian HTTP auth belum ada.'
ai['x-legacy-adapter'] = {'input_legacy_status': 'ready_for_review', 'canonical_status': 'needs_review', 'rule': 'Mapping hanya di boundary adapter sumber legacy. Wire response v1 wajib canonical, ready_for_review ditolak schema. Jangan mapping unavailable/error menjadi sukses.'}
ai['x-provider-policy'] = {k: DECISIONS['ai_contract'][k] for k in ['provider_timeout_seconds', 'provider_automatic_retries', 'provider_enabled_default', 'provider_daily_request_budget_default', 'data_rule']}
for filename, document in [('app.openapi.yaml', base), ('ai.openapi.yaml', ai)]:
    (OUT / filename).write_text(yaml.safe_dump(document, allow_unicode=True, sort_keys=False), encoding='utf-8')
all_examples = []
for service, document in [('app', base), ('ai', ai)]:
    for path, methods in document['paths'].items():
        for method, op in methods.items():
            if 'requestBody' in op:
                media = op['requestBody']['content']['application/json']
                all_examples.append({'service': service, 'operation': method.upper() + ' ' + path, 'direction': 'request', 'schema': media['schema'], 'value': media['examples']['synthetic_only']['value']})
            for status, resp in op['responses'].items():
                media = resp['content']['application/json']
                all_examples.append({'service': service, 'operation': method.upper() + ' ' + path, 'direction': 'response', 'http_status': int(status), 'schema': media['schema'], 'value': media['examples']['synthetic_only']['value']})
(OUT / 'examples.json').write_text(json.dumps({'tag': 'SYNTHETIC ONLY', 'notice': 'Bukan hasil service, DB, model atau provider nyata.', 'examples': all_examples}, indent=2, ensure_ascii=False), encoding='utf-8')
cases = []


def case(name, kind, value, expected, **extra):
    cases.append({'name': name, 'kind': kind, 'value': value, 'expected': expected, **extra})


case('pickup_without_address', 'schema', create, 'valid', schema='OrderCreate')
case('delivery_address_required', 'schema', {**create, 'delivery_required': True}, 'invalid', schema='OrderCreate')
case('delivery_address_valid', 'schema', {**create, 'delivery_required': True, 'address': 'SYNTHETIC ONLY alamat A'}, 'valid', schema='OrderCreate')
case('blank_address_invalid', 'schema', {**create, 'delivery_required': True, 'address': '   '}, 'invalid', schema='OrderCreate')
for field, value in [('order_id', 'client-id'), ('total', 1), ('unit_price', 1), ('creator_user_id', 'other'), ('role', 'admin')]:
    case('reject_client_' + field, 'schema', {**create, field: value}, 'invalid', schema='OrderCreate')
case('reject_item_price', 'schema', {**create, 'items': [{**item, 'unit_price': 1}]}, 'invalid', schema='OrderCreate')
case('reject_item_id', 'schema', {**create, 'items': [{**item, 'order_item_id': 'client-id'}]}, 'invalid', schema='OrderCreate')
for qty in [0, -1, 1.0001, 1000000.001, '1.2']:
    case('invalid_qty_' + str(qty), 'schema', {**create, 'items': [{**item, 'quantity': qty}]}, 'invalid', schema='OrderCreate')
case('quantity_1001_valid', 'schema', {**create, 'items': [{**item, 'quantity': 1.001}]}, 'valid', schema='OrderCreate')
case('unknown_unit', 'catalog', [{**item, 'unit': 'kg'}], 'invalid', catalog=[product])
case('unknown_product', 'catalog', [{**item, 'product_id': 'unknown'}], 'invalid', catalog=[product])
case('explicit_unit_valid', 'catalog', [item], 'valid', catalog=[product])
case('margin_is_not_probability', 'schema', examples['Intent'], 'valid', schema='Intent')
case('negative_margin_valid', 'schema', {**examples['Intent'], 'score': -2.4}, 'valid', schema='Intent')
case('probability_over_one', 'schema', {**examples['Intent'], 'score_type': 'probability'}, 'invalid', schema='Intent')
case('probability_valid', 'schema', {**examples['Intent'], 'score_type': 'probability', 'score': 0.5}, 'valid', schema='Intent')
case('unavailable_null', 'schema', {**examples['Intent'], 'score_type': 'unavailable', 'score': None}, 'valid', schema='Intent')
case('unavailable_non_null', 'schema', {**examples['Intent'], 'score_type': 'unavailable'}, 'invalid', schema='Intent')
case('unknown_intent', 'schema', {**examples['Intent'], 'intent': 'cek_stok'}, 'invalid', schema='Intent')
case('legacy_rejected_on_wire', 'schema', {**examples['Draft'], 'draft_status': 'ready_for_review'}, 'invalid', schema='Draft')
case('legacy_adapter_explicit', 'legacy', 'ready_for_review', 'needs_review')
case('canonical_adapter_identity', 'legacy', 'needs_review', 'needs_review')
case('draft_no_price', 'schema', {**examples['Draft'], 'items': [{**item, 'unit_price': 1}]}, 'invalid', schema='Draft')
case('ai_reject_address', 'schema', {**examples['GenerateDraftRequest'], 'address': 'personal'}, 'invalid', schema='GenerateDraftRequest')
case('intent_reject_customer_name', 'schema', {**examples['IntentRequest'], 'customer_alias': 'personal'}, 'invalid', schema='IntentRequest')
for name, old, new, owner, header, expected in [
    ('same_payload_replay', create, copy.deepcopy(create), 'creator-a', cid, 'replay_expected'),
    ('different_payload_conflict', create, {**create, 'customer_alias': 'SYNTHETIC ONLY changed'}, 'creator-a', cid, 'idempotency_conflict'),
    ('header_mismatch', create, create, 'creator-a', rid, 'invalid_request'),
    ('different_creator_new_scope', create, create, 'creator-b', cid, 'new_scope_expected'),
    ('decimal_equivalent_replay', {**create, 'items': [{**item, 'quantity': 1}]}, {**create, 'items': [{**item, 'quantity': 1.0}]}, 'creator-a', cid, 'replay_expected'),
]:
    case(name, 'idempotency', new, expected, previous=old, stored_creator='creator-a', creator=owner, header=header)
case('money_half_up', 'money', {'quantity': '0.001', 'unit_price': 500}, [1, 1])
case('money_round_down', 'money', {'quantity': '0.001', 'unit_price': 499}, [1, 0])
case('money_milli_exact', 'money', {'quantity': '1.235', 'unit_price': 1000}, [1235, 1235])
case('snapshot_stays_valid_after_catalog_price_change', 'snapshot', order, 'valid', current_catalog=[{**product, 'unit_price': 9999}])
case('snapshot_reject_wrong_quantity_milli', 'snapshot', {**order, 'items': [{**snapshot, 'quantity_milli': 1234}]}, 'invalid')
case('snapshot_reject_wrong_line_total', 'snapshot', {**order, 'items': [{**snapshot, 'line_total': 1}]}, 'invalid')
case('snapshot_reject_wrong_order_total', 'snapshot', {**order, 'total': 1}, 'invalid')
case('idempotency_header_optional', 'idempotency', create, 'replay_expected', previous=create, stored_creator='creator-a', creator='creator-a', header=None)
case('idempotency_object_key_order_irrelevant', 'idempotency', dict(reversed(list(create.items()))), 'replay_expected', previous=create, stored_creator='creator-a', creator='creator-a', header=cid)
case('new_uuid_new_scope', 'idempotency', {**create, 'client_request_id': rid}, 'new_scope_expected', previous=create, stored_creator='creator-a', creator='creator-a', header=rid)
case('needs_review_requires_items', 'schema', {**examples['Draft'], 'items': []}, 'invalid', schema='Draft')
case('clarification_requires_question', 'schema', {**examples['Draft'], 'draft_status': 'needs_clarification'}, 'invalid', schema='Draft')
case('rejected_requires_empty_items', 'schema', {**examples['Draft'], 'draft_status': 'rejected'}, 'invalid', schema='Draft')
case('reject_21_order_items', 'schema', {**create, 'items': [item] * 21}, 'invalid', schema='OrderCreate')
case('invalid_client_request_uuid', 'schema', {**create, 'client_request_id': 'not-uuid'}, 'invalid', schema='OrderCreate')
case('intent_text_too_long', 'schema', {'text': 'S' * 1001}, 'invalid', schema='IntentRequest')
(OUT / 'semantic-fixtures.json').write_text(json.dumps({'tag': 'SYNTHETIC ONLY', 'notice': 'Reference expectation, bukan auth/DB/provider atau idempotency runtime.', 'cases': cases}, indent=2, ensure_ascii=False), encoding='utf-8')
print(json.dumps({'documents': 2, 'operations': sum(len(x) for x in paths.values()) + sum(len(x) for x in ai['paths'].values()), 'examples': len(all_examples), 'semantic_cases': len(cases)}))
