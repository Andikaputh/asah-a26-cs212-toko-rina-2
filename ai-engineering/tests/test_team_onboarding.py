import importlib.util,json,sqlite3,time
from datetime import datetime,timedelta,timezone
from pathlib import Path

def module():
    path=Path(__file__).parents[1]/'scripts/team_setup.py'
    spec=importlib.util.spec_from_file_location('team_setup_test',path);value=importlib.util.module_from_spec(spec);spec.loader.exec_module(value);return value

def test_doctor_reports_missing_runtime_without_creating_or_leaking_secrets(tmp_path,monkeypatch,capsys):
    m=module();(tmp_path/'ai-engineering').mkdir();(tmp_path/'ai-engineering/.env').write_text('NVIDIA_API_KEY=PRIVATE-TEST-KEY-NEVER-PRINT\nTAVILY_API_KEY=PRIVATE-TAVILY-TEST\n')
    monkeypatch.setattr(m,'PORTS',());monkeypatch.setattr(m,'prerequisites',lambda:({'git':'test','node':'test','npm':'test'},[]))
    runtime=tmp_path/'private-runtime'
    assert m.doctor(tmp_path,runtime,'controlled-demo')==2
    text=capsys.readouterr().out;data=json.loads(text)
    assert 'PRIVATE-TEST-KEY' not in text and 'PRIVATE-TAVILY-TEST' not in text
    assert not runtime.exists() and not data['runtime_status']['exists']
    assert data['provider_configuration_present']['NVIDIA_API_KEY']
    assert any('Runtime belum ada' in x for x in data['failures_id'])

def test_worker_status_requires_unexpired_real_lease_and_enabled_configuration(tmp_path):
    m=module();path=tmp_path/'advisory.sqlite3'
    with sqlite3.connect(path) as db:
        db.executescript("CREATE TABLE leases(name TEXT,expires REAL);CREATE TABLE scheduler_configuration(id INTEGER,enabled INTEGER);")
        db.execute('INSERT INTO scheduler_configuration VALUES(1,1)')
        db.execute('INSERT INTO leases VALUES(?,?)',('rinainsight-worker',time.time()+30))
    assert m.worker_state(tmp_path)['active']
    with sqlite3.connect(path) as db:db.execute('UPDATE leases SET expires=0')
    assert not m.worker_state(tmp_path)['active']

def test_expired_or_future_policy_is_not_renewed_by_doctor(tmp_path):
    m=module();path=tmp_path/'policy.json';now=datetime.now(timezone.utc)
    for start,end in [(now-timedelta(days=2),now-timedelta(days=1)),(now+timedelta(hours=1),now+timedelta(hours=2))]:
        path.write_text(json.dumps({'valid_from':start.isoformat(),'valid_until':end.isoformat()}));before=path.read_bytes()
        assert not m.fresh(path) and path.read_bytes()==before
