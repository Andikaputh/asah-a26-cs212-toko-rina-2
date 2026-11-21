"""Validator referensi kontrak v1. Tidak melakukan training atau memberi izin data."""
import argparse
import json
from pathlib import Path
import sys
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

ROOT = Path(__file__).resolve().parent
SCHEMAS = ROOT.parents[1] / 'contracts' / 'v1' / 'data'


def unique_pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('Kunci JSON berulang: ' + key)
        result[key] = value
    return result


def bad_constant(value):
    raise ValueError('Konstanta JSON tidak sah: ' + value)


def parse_json(text):
    value = json.loads(text, object_pairs_hook=unique_pairs, parse_constant=bad_constant)
    # Escape surrogate tunggal tidak boleh lolos menjadi teks Unicode rusak.
    json.dumps(value, ensure_ascii=False).encode('utf-8')
    return value


def load_json(path):
    return parse_json(Path(path).read_text(encoding='utf-8'))


def schema_check(value, filename):
    registry = Registry().with_resources(
        (p.as_uri(), Resource.from_contents(load_json(p)))
        for p in SCHEMAS.glob('*.schema.json')
    )
    path = SCHEMAS / filename
    schema = dict(load_json(path), **{'$id': path.as_uri()})
    errors = list(Draft202012Validator(schema, registry=registry).iter_errors(value))
    if errors:
        raise ValueError('Skema ' + filename + ' gagal pada ' + '/'.join(map(str, errors[0].absolute_path)) + ' aturan ' + str(errors[0].validator))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind', choices=['intent','catalog','process'])
    parser.add_argument('--profile', choices=['staging', 'release'], default='staging')
    parser.add_argument('--data', type=Path, required=True)
    parser.add_argument('--registry', type=Path)
    parser.add_argument('--manifest', type=Path)
    parser.add_argument('--fixture', action='store_true')
    args = parser.parse_args()
    try:
        from quality import validate_intent
        from auxiliary import validate_catalog, validate_process
        if args.kind == 'intent':
            result = validate_intent(args.data, args.registry, args.profile, args.manifest, args.fixture)
        elif args.kind == 'catalog':
            result = validate_catalog(args.data, args.registry, args.profile, args.fixture)
        else:
            result = validate_process(args.data, args.profile)
        print(json.dumps(result, ensure_ascii=False))
        return 0
    except (ValueError, OSError) as exc:
        print(json.dumps({'ok': False, 'error': str(exc)}, ensure_ascii=False))
        return 1


if __name__ == '__main__':
    sys.exit(main())
