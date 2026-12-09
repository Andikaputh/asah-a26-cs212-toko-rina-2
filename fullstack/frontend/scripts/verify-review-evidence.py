"""Verify locally retained disposable QA snapshots and protected checkout evidence.

Read only: never opens a store DB, writes business data, stages or commits files.
Raw snapshots remain ignored; output contains assertions and fixture totals only.
"""
from pathlib import Path
import datetime, hashlib, json, subprocess

root = Path(__file__).resolve().parents[3]
evidence = root / 'docs/ui-redesign-v2/implementation/evidence'
out = evidence / 'review-blockers'
before = json.loads((evidence / 'review-blockers-before.json').read_text())['tables']
after = json.loads((evidence / 'review-blockers-after.json').read_text())['tables']
new = [t for t in after['transactions'] if t['id'] not in {x['id'] for x in before['transactions']}]
sale = new[0] if len(new) == 1 else {}
stock = lambda tables, key: next(x['stock'] for x in tables['items'] if x['id'] == key)
checks = {
    'oneNewSale8to9': len(before['transactions']) == 8 and len(after['transactions']) == 9 and len(new) == 1,
    'cashTotal8500': sale.get('payment_method') == 'CASH' and sale.get('grand_total') == 8500,
    'cashReceived10000Change1500': sale.get('cash_given') == 10000 and sale.get('change_amount') == 1500,
    'paidLedger8500NoReceivable': sale.get('paid_amount') == 8500 and sale.get('sisa_piutang') == 0,
    'baseStock420to419': stock(before, 'QA-BAT') == 420 and stock(after, 'QA-BAT') == 419,
    'allOtherStockUnchanged': all(stock(before, x['id']) == stock(after, x['id']) for x in before['items'] if x['id'] != 'QA-BAT'),
    'productCountRemains12': len(before['items']) == len(after['items']) == 12,
}
stateful = {'scope': 'Disposable QA SQLite only; saved through the browser UI without printing.', 'invoice': sale.get('invoice_no'), 'checks': checks}
(out / 'stateful-regression-final.json').write_text(json.dumps(stateful, indent=2), encoding='utf-8')

def git(path, *args):
    return subprocess.check_output(['git', '-C', str(path), *args], text=True, encoding='utf-8').strip()

protected = json.loads((evidence / 'protected-before.json').read_text())
protection = {}
for name, old in protected.items():
    path = root.parent / name
    protection[name] = {
        'headUnchanged': git(path, 'rev-parse', 'HEAD') == old['head'],
        'statusUnchanged': git(path, 'status', '--porcelain', '--untracked-files=all') == old['status'].strip(),
        'refsUnchanged': git(path, 'show-ref') == old['refs'].strip(),
        'stashUnchanged': git(path, 'rev-parse', 'refs/stash') == old['stash'],
        'fileHashesUnchanged': all((path / rel).exists() and hashlib.sha256((path / rel).read_bytes()).hexdigest() == sha for rel, sha in old['hashes'].items()),
        'filesChecked': len(old['hashes']),
    }
protection['redesign'] = {'branch': git(root, 'branch', '--show-current'), 'head': git(root, 'rev-parse', 'HEAD'), 'stagedFiles': git(root, 'diff', '--cached', '--name-only')}
(out / 'repository-protection-final.json').write_text(json.dumps(protection, indent=2), encoding='utf-8')
print(json.dumps({'stateful': stateful, 'protection': protection}, indent=2))
assert all(checks.values()), checks
assert all(all(v for k, v in result.items() if k != 'filesChecked') for name, result in protection.items() if name != 'redesign'), protection
assert protection['redesign']['branch'] == 'feat/ui-reference-driven-redesign'
assert protection['redesign']['head'].startswith('60c2a0d') and not protection['redesign']['stagedFiles']
