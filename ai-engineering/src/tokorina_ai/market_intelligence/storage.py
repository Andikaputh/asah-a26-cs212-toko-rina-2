import hashlib
import json
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path

from .config import SafeError


class Storage:
    """Separate advisory store, not the POS database. SQLite transactions guard
    leases and send reservations across API processes and scheduler workers.
    """
    def __init__(self, path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.connection() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, started REAL, status TEXT, result TEXT);
                CREATE TABLE IF NOT EXISTS sources(run_id TEXT, id TEXT, data TEXT, PRIMARY KEY(run_id,id));
                CREATE TABLE IF NOT EXISTS events(run_id TEXT, id TEXT, data TEXT, PRIMARY KEY(run_id,id));
                CREATE TABLE IF NOT EXISTS recommendations(run_id TEXT, product_id TEXT, tariff TEXT, data TEXT,
                    PRIMARY KEY(run_id,product_id,tariff));
                CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY, analysis_id TEXT,
                    channel TEXT, recipient_hash TEXT, digest TEXT, status TEXT, code TEXT, created REAL,
                    UNIQUE(channel,recipient_hash,digest));
                CREATE TABLE IF NOT EXISTS leases(name TEXT PRIMARY KEY, owner TEXT, expires REAL);
                CREATE TABLE IF NOT EXISTS web_cache(key TEXT PRIMARY KEY, data TEXT, expires REAL);
                CREATE TABLE IF NOT EXISTS checkpoints(run_id TEXT PRIMARY KEY, state TEXT NOT NULL,
                    digest TEXT NOT NULL, updated REAL NOT NULL, resumed_by TEXT);
                CREATE TABLE IF NOT EXISTS notification_receipts(notification_id INTEGER PRIMARY KEY,
                    provider_message_id TEXT, latency_ms INTEGER, http_status INTEGER, notification_timestamp TEXT);
            """)

    @contextmanager
    def connection(self):
        db = sqlite3.connect(self.path, timeout=5)
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    def acquire(self, name, owner, ttl):
        now = time.time()
        with self.connection() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT * FROM leases WHERE name=?", (name,)).fetchone()
            if row and row["expires"] > now:
                return False
            db.execute("INSERT OR REPLACE INTO leases VALUES(?,?,?)", (name, owner, now + ttl))
            # A crashed process is never treated as a successful run/delivery.
            db.execute("UPDATE runs SET status='interrupted' WHERE status='running' AND started<?", (now - ttl,))
            return True

    def release(self, name, owner):
        with self.connection() as db:
            db.execute("DELETE FROM leases WHERE name=? AND owner=?", (name, owner))

    def start(self, run_id):
        with self.connection() as db:
            db.execute("INSERT INTO runs VALUES(?,?,?,NULL)", (run_id, time.time(), "running"))

    def save(self, analysis, checkpoint=None):
        data = analysis.model_dump_json()
        with self.connection() as db:
            db.execute("UPDATE runs SET status=?,result=? WHERE id=?", (analysis.run_status, data, analysis.analysis_id))
            for s in analysis.sources:
                db.execute("INSERT INTO sources VALUES(?,?,?)", (analysis.analysis_id, s.id, s.model_dump_json()))
            for e in analysis.relevant_events:
                db.execute("INSERT INTO events VALUES(?,?,?)", (analysis.analysis_id, e.event_id, e.model_dump_json()))
            for r in analysis.product_recommendations:
                db.execute("INSERT INTO recommendations VALUES(?,?,?,?)", (analysis.analysis_id, r.product_id, r.tariff, r.model_dump_json()))
            if checkpoint is not None:
                self._checkpoint_write(db, analysis.analysis_id, checkpoint)

    def _checkpoint_write(self, db, run_id, state):
        from .recovery import digest
        data = json.dumps(state, ensure_ascii=False)
        if len(data) > 2_000_000 or '"reasoning_content"' in data:
            raise SafeError('INVALID_CHECKPOINT_PAYLOAD')
        db.execute('INSERT INTO checkpoints(run_id,state,digest,updated) VALUES(?,?,?,?) '
                   'ON CONFLICT(run_id) DO UPDATE SET state=excluded.state,digest=excluded.digest,updated=excluded.updated',
                   (run_id, data, digest(state), time.time()))

    def save_checkpoint(self, run_id, state):
        with self.connection() as db:
            self._checkpoint_write(db, run_id, state)

    def checkpoint(self, run_id, inspect=False):
        from .recovery import digest
        with self.connection() as db:
            row = db.execute('SELECT * FROM checkpoints WHERE run_id=?', (run_id,)).fetchone()
        if not row:
            raise SafeError('CHECKPOINT_UNAVAILABLE_LEGACY_RUN')
        state = json.loads(row['state'])
        if digest(state) != row['digest']:
            raise SafeError('CHECKPOINT_INTEGRITY_FAILED')
        if row['resumed_by'] and not inspect:
            raise SafeError('CHECKPOINT_ALREADY_RESUMED')
        if inspect:
            state['resumed_by']=row['resumed_by']
        return state

    def claim_resume(self, parent_id, child_id, expected_state, child_state):
        from .recovery import digest
        with self.connection() as db:
            db.execute('BEGIN IMMEDIATE')
            row = db.execute('SELECT * FROM checkpoints WHERE run_id=?', (parent_id,)).fetchone()
            if not row or row['resumed_by'] or row['digest'] != digest(expected_state):
                raise SafeError('CHECKPOINT_ALREADY_RESUMED_OR_CHANGED')
            db.execute('UPDATE checkpoints SET resumed_by=? WHERE run_id=?', (child_id, parent_id))
            db.execute('INSERT INTO runs VALUES(?,?,?,NULL)', (child_id, time.time(), 'running'))
            self._checkpoint_write(db, child_id, child_state)

    def fail(self, run_id, code, diagnostics=None, activity=None, usage=None, sources=None, quantitative_evidence=None):
        with self.connection() as db:
            db.execute("UPDATE runs SET status='failed',result=? WHERE id=?", (json.dumps({"code": code,
                "diagnostics": diagnostics or {}, "tool_activity": activity or [], "usage": usage or {},
                'partial_source_count':len(sources or []),'quantitative_evidence':[o.model_dump(mode='json') for o in (quantitative_evidence or [])]}), run_id))
            for source in sources or []:
                db.execute('INSERT OR REPLACE INTO sources VALUES(?,?,?)',(run_id,source.id,source.model_dump_json()))

    def runs(self, limit=25):
        with self.connection() as db:
            return [dict(row) for row in db.execute("SELECT id,started,status FROM runs ORDER BY started DESC LIMIT ?", (limit,))]

    def result(self, run_id):
        with self.connection() as db:
            row = db.execute("SELECT status,result FROM runs WHERE id=?", (run_id,)).fetchone()
            if not row:
                raise SafeError("UNKNOWN_RUN")
            return {"status": row["status"], "result": json.loads(row["result"]) if row["result"] else None}

    def rows(self, table, run_id=None, limit=100):
        if table not in {"sources", "events", "recommendations", "notifications"}:
            raise SafeError("INVALID_RESOURCE")
        with self.connection() as db:
            if table == "notifications":
                return [dict(r) for r in db.execute("SELECT id,analysis_id,channel,status,code,created FROM notifications ORDER BY id DESC LIMIT ?", (limit,))]
            rows = db.execute(f"SELECT data FROM {table} WHERE run_id=? LIMIT ?", (run_id, limit))
            return [json.loads(row["data"]) for row in rows]

    def reserve_notification(self, analysis_id, channel, recipient, digest):
        recipient_hash = hashlib.sha256(recipient.encode()).hexdigest()
        with self.connection() as db:
            try:
                row = db.execute("INSERT INTO notifications(analysis_id,channel,recipient_hash,digest,status,code,created) VALUES(?,?,?,?,?,?,?)",
                    (analysis_id, channel, recipient_hash, digest, "unknown", "SEND_RESERVED_NO_AUTOMATIC_RETRY", time.time()))
                return row.lastrowid
            except sqlite3.IntegrityError:
                return None

    def reserve_scheduled_notification(self, analysis_id, channel, recipient, slot):
        """Independent per-slot digest lane; original material/content dedup stays intact.

        A retry with a new result, new policy or changed prose still cannot reserve
        the same recipient/channel/slot twice. Ambiguous reservations are retained.
        """
        recipient_hash = hashlib.sha256(recipient.encode()).hexdigest()
        key = hashlib.sha256(('scheduled-digest-v1:' + slot).encode()).hexdigest()
        with self.connection() as db:
            db.execute('BEGIN IMMEDIATE')
            context = db.execute("SELECT 1 FROM scheduled_executions WHERE slot=? AND analysis_id=? AND status IN ('running','completed')", (slot, analysis_id)).fetchone()
            if not context:
                raise SafeError('SCHEDULED_DIGEST_CONTEXT_REQUIRED')
            try:
                row = db.execute("INSERT INTO notifications(analysis_id,channel,recipient_hash,digest,status,code,created) VALUES(?,?,?,?,?,?,?)",
                    (analysis_id, channel, recipient_hash, key, 'unknown', 'SEND_RESERVED_NO_AUTOMATIC_RETRY', time.time()))
                return row.lastrowid
            except sqlite3.IntegrityError:
                return None

    def finish_notification(self, notification_id, status, code, receipt=None):
        with self.connection() as db:
            db.execute("UPDATE notifications SET status=?,code=? WHERE id=?", (status, code, notification_id))
            if receipt:
                db.execute('INSERT OR REPLACE INTO notification_receipts VALUES(?,?,?,?,?)',
                    (notification_id,receipt.get('provider_message_id'),receipt.get('latency_ms'),receipt.get('http_status'),receipt.get('notification_timestamp')))

    def cache_get(self, key):
        with self.connection() as db:
            row = db.execute("SELECT data FROM web_cache WHERE key=? AND expires>?", (key, time.time())).fetchone()
            return json.loads(row["data"]) if row else None

    def cache_put(self, key, value, ttl=3600):
        with self.connection() as db:
            db.execute("DELETE FROM web_cache WHERE expires<?", (time.time(),))
            db.execute("INSERT OR REPLACE INTO web_cache VALUES(?,?,?)", (key, json.dumps(value), time.time() + ttl))
