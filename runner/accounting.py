"""Private per-job stage timing and provider request accounting. No request bodies or keys are stored."""
from collections import defaultdict
from contextlib import closing, contextmanager
from contextvars import ContextVar
from decimal import Decimal, InvalidOperation
import hashlib
import sqlite3
import threading
import time

STAGES = ("mediaPreparation", "noteDetection", "visualReview", "export")
DECISIONS = "https://openrouter.ai/api/alpha/decisions"
CHAT = "https://openrouter.ai/api/v1/chat/completions"


_review_item = ContextVar("review_item", default=None)


@contextmanager
def track_review_item(item_hash):
    """Identify an in-flight fingering in this thread without storing its prompt or credentials."""
    token = _review_item.set(item_hash)
    try:
        yield
    finally:
        _review_item.reset(token)


def usd(value):
    try:
        cost = Decimal(str(value))
        return cost if cost.is_finite() and cost >= 0 else None
    except (ValueError, InvalidOperation):
        return None


class Ledger:
    def __init__(self, job):
        self.path = job / "accounting.sqlite3"
        legacy = (job / "work").exists() or (job / "assets").exists()
        with self.db() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS origin (id INTEGER PRIMARY KEY, legacy INTEGER NOT NULL);
                CREATE TABLE IF NOT EXISTS stages (stage TEXT, seconds REAL, finished INTEGER DEFAULT 0);
                CREATE TABLE IF NOT EXISTS attempts (input TEXT, model TEXT, receipt TEXT, http_status INTEGER);
                CREATE TABLE IF NOT EXISTS unreceipted_charges (attempt INTEGER PRIMARY KEY, usd TEXT NOT NULL);
                CREATE INDEX IF NOT EXISTS attempts_receipt ON attempts(receipt);
                CREATE TABLE IF NOT EXISTS review_attempt_items (
                    attempt INTEGER PRIMARY KEY, item_hash TEXT NOT NULL, sent_ms INTEGER NOT NULL, received_ms INTEGER
                );
                CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY, input TEXT, model TEXT, usd TEXT);
                CREATE TABLE IF NOT EXISTS review_wave_members (
                    batch TEXT NOT NULL, kind TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(kind,value));
                CREATE INDEX IF NOT EXISTS review_wave_batch ON review_wave_members(batch);
                CREATE VIEW IF NOT EXISTS unlinked_attempts AS
                    SELECT a.rowid AS attempt_no,a.* FROM attempts a WHERE a.receipt IS NULL AND NOT EXISTS (
                        SELECT 1 FROM review_wave_members w WHERE w.kind='attempt' AND w.value=CAST(a.rowid AS TEXT));
            """)
            db.execute("INSERT OR IGNORE INTO origin VALUES (1,?)", (legacy,))

    @contextmanager
    def db(self):
        with closing(sqlite3.connect(self.path, timeout=15)) as db, db:
            yield db

    @contextmanager
    def stage(self, name):
        if name not in STAGES and name != "disputeReview":
            raise ValueError("Unknown timing stage")
        with self.db() as db:
            row = db.execute("INSERT INTO stages(stage) VALUES (?)", (name,)).lastrowid
        start = time.monotonic()
        done = threading.Event()
        def checkpoint(finished):
            seconds = time.monotonic() - start
            with self.db() as db:
                db.execute("UPDATE stages SET seconds=?, finished=? WHERE rowid=?", (seconds, finished, row))
        def heartbeat():
            while not done.wait(10):
                checkpoint(False)
        worker = threading.Thread(target=heartbeat, daemon=True)
        worker.start()
        try:
            yield
        finally:
            done.set()
            worker.join()
            checkpoint(True)

    @staticmethod
    def receipt(db, request_id, input_type, model, cost):
        if not isinstance(request_id, str) or not 0 < len(request_id) <= 256:
            return
        price = usd(cost)
        db.execute("""INSERT INTO receipts VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET
                      usd=COALESCE(receipts.usd,excluded.usd)""",
                   (request_id, input_type, model, str(price) if price is not None else None))

    def record_saved(self, rows):
        # Include known successful calls that predate the ledger or a response checkpoint.
        with self.db() as db:
            for reply in rows:
                if reply.get("reconciledWave") and not reply.get("request_id"):
                    continue
                self.receipt(db, reply["request_id"], reply.get("inputType", "video"),
                             reply["model"], reply.get("cost_usd"))

    def post(self, send, input_type, url, **kwargs):
        if url not in (DECISIONS, CHAT, "https://openrouter.ai/api/v1/responses"):
            return send(url, **kwargs)
        model = kwargs["json"]["model"]
        with self.db() as db:
            row = db.execute("INSERT INTO attempts(input,model) VALUES (?,?)", (input_type, model)).lastrowid
            item_hash = _review_item.get()
            if item_hash and input_type == "fretboard-crops":
                db.execute("INSERT INTO review_attempt_items(attempt,item_hash,sent_ms) VALUES (?,?,?)",
                           (row,item_hash,time.time_ns() // 1_000_000))
        # A transport exception or process interruption leaves an explicit unreceipted attempt.
        response = send(url, **kwargs)
        try:
            data = response.json()
        except ValueError:
            data = {}
        data = data if isinstance(data, dict) else {}
        request_id = data.get("id")
        if not isinstance(request_id, str) or not 0 < len(request_id) <= 256:
            request_id = None
        reported_model = data.get("model")
        if not isinstance(reported_model, str) or not 0 < len(reported_model) <= 200:
            reported_model = model
        usage = data.get("usage")
        price = usd(usage.get("cost")) if isinstance(usage, dict) else None
        with self.db() as db:
            self.receipt(db, request_id, input_type, reported_model, price)
            if request_id is None and price is not None:
                db.execute("INSERT INTO unreceipted_charges VALUES (?,?)", (row, str(price)))
            db.execute("UPDATE attempts SET receipt=?,http_status=? WHERE rowid=?",
                       (request_id, response.status_code, row))
            if item_hash and input_type == "fretboard-crops":
                db.execute("UPDATE review_attempt_items SET received_ms=? WHERE attempt=?",
                           (time.time_ns() // 1_000_000,row))
        return response

    def has_tracked_review_items(self):
        with self.db() as db:
            return db.execute("SELECT 1 FROM review_attempt_items LIMIT 1").fetchone() is not None

    def tracked_review_receipts(self):
        with self.db() as db:
            rows = db.execute("""SELECT k.item_hash, r.id, r.model, r.usd
                FROM review_attempt_items k JOIN attempts a ON a.rowid=k.attempt
                JOIN receipts r ON r.id=a.receipt WHERE a.http_status=200 ORDER BY a.rowid""")
            return {key:(receipt,model,cost) for key,receipt,model,cost in rows}

    def reconciled_review_items(self):
        with self.db() as db:
            return dict(db.execute("SELECT value,batch FROM review_wave_members WHERE kind='item'"))

    def settle_review_wave(self, model, anchor, charges, item_keys):
        """Record a provider-confirmed set without assigning a receipt to an individual fingering."""
        n = len(charges)
        if not n or len(set(item_keys)) != n or any(usd(value) is None for value in charges.values()):
            raise ValueError("Invalid batch accounting evidence")
        if any(not isinstance(k,str) or not 0 < len(k) <= 256 for k in charges) or anchor in charges:
            raise ValueError("Invalid batch receipts")
        group = hashlib.sha256(repr((model,anchor,sorted(charges),sorted(item_keys))).encode()).hexdigest()
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            previous = dict(db.execute("""SELECT r.id,r.usd FROM review_wave_members w
                JOIN receipts r ON r.id=w.value WHERE w.batch=? AND w.kind='receipt'""",(group,)))
            if previous:
                if {k:usd(v) for k,v in previous.items()} != {k:usd(v) for k,v in charges.items()}:
                    raise ValueError("Reconciliation conflicts with the saved prices")
                return
            if not db.execute("SELECT 1 FROM receipts WHERE id=? AND model=? AND input='fretboard-crops'",
                              (anchor,model)).fetchone():
                raise ValueError("The provider wave's confirmed sibling is absent")
            pending = list(db.execute("""SELECT a.attempt_no,k.item_hash FROM unlinked_attempts a
                LEFT JOIN review_attempt_items k ON k.attempt=a.attempt_no
                LEFT JOIN unreceipted_charges u ON u.attempt=a.attempt_no
                WHERE a.input='fretboard-crops' AND a.model=? AND a.http_status IS NULL AND u.usd IS NULL""",(model,)))
            if len(pending) != n or any(key and key not in item_keys for _,key in pending):
                raise ValueError("The interrupted request set does not match the evidence")
            for receipt,price in charges.items():
                if db.execute("SELECT 1 FROM receipts WHERE id=?",(receipt,)).fetchone():
                    raise ValueError("A supplied receipt was already recorded")
                self.receipt(db,receipt,"fretboard-crops",model,price)
            members = [("attempt",str(num)) for num,_ in pending]
            members += [("receipt",receipt) for receipt in charges]
            members += [("item",key) for key in item_keys]
            db.executemany("INSERT INTO review_wave_members VALUES (?,?,?)",[(group,k,v) for k,v in members])

    def previous_visual_attempts(self, input_type):
        with self.db() as db:
            stages = db.execute("SELECT COUNT(*) FROM stages WHERE stage='disputeReview'").fetchone()[0]
            attempts = db.execute("""SELECT a.receipt, a.http_status, r.usd FROM attempts a
                LEFT JOIN receipts r ON r.id=a.receipt WHERE a.input=? ORDER BY a.rowid""", (input_type,)).fetchall()
        return stages, attempts

    def second_review_spend(self):
        """Return settled charges only if every earlier GLM attempt can be accounted for."""
        method = "fretboard-crops"
        with self.db() as db:
            unknown = db.execute("""
                SELECT COUNT(*) FROM unlinked_attempts a LEFT JOIN unreceipted_charges c ON c.attempt=a.attempt_no
                WHERE a.input=? AND c.usd IS NULL
                  AND (a.http_status IS NULL OR a.http_status NOT IN (401,402,403))""", (method,)).fetchone()[0]
            charges = [usd(r[0]) for r in db.execute(
                "SELECT usd FROM receipts WHERE input=? UNION ALL "
                "SELECT c.usd FROM unreceipted_charges c JOIN attempts a ON c.attempt=a.rowid WHERE a.input=?",
                (method,method))]
        return None if unknown or any(c is None for c in charges) else sum(charges, Decimal("0"))

    def prices(self):
        with self.db() as db:
            return {key:usd(cost) for key, cost in db.execute("SELECT id,usd FROM receipts")}

    def set_prices(self, prices):
        with self.db() as db:
            db.executemany("UPDATE receipts SET usd=? WHERE id=? AND usd IS NULL",
                           [(str(cost), key) for key, cost in prices.items() if cost is not None])

    def summary(self, skipped_stages=()):
        with self.db() as db:
            legacy = bool(db.execute("SELECT legacy FROM origin").fetchone()[0])
            stages = list(db.execute("SELECT stage,seconds,finished FROM stages"))
            receipts = list(db.execute("SELECT input,model,usd FROM receipts"))
            unidentified = [usd(row[0]) for row in db.execute("SELECT usd FROM unreceipted_charges")]
            untracked = db.execute("""SELECT COUNT(*) FROM receipts WHERE NOT EXISTS
                                      (SELECT 1 FROM attempts WHERE attempts.receipt=receipts.id) AND NOT EXISTS
                                      (SELECT 1 FROM review_wave_members WHERE kind='receipt' AND value=receipts.id)""").fetchone()[0]
            unreceipted_groups = [
                {"inputType":method, "model":model, "attempts":count, "reportedUsd":float(cost) if cost is not None else None}
                for method, model, count, cost in db.execute("""
                    SELECT a.input,a.model,COUNT(*),SUM(CAST(c.usd AS REAL))
                    FROM unlinked_attempts a LEFT JOIN unreceipted_charges c ON c.attempt=a.attempt_no
                    GROUP BY a.input,a.model ORDER BY a.input,a.model""")
            ]
            attempts = db.execute("SELECT COUNT(*) FROM attempts").fetchone()[0]
            missing = db.execute("SELECT COUNT(*) FROM unlinked_attempts").fetchone()[0]
            wave_receipts = db.execute("SELECT COUNT(*) FROM review_wave_members WHERE kind='receipt'").fetchone()[0]
        stage_seconds = {name:(0 if name in skipped_stages else None) for name in STAGES}
        for stage, seconds, _ in stages:
            if seconds is not None:
                stage_seconds[stage] = (stage_seconds.get(stage) or 0) + seconds
        durations = [seconds for seconds in stage_seconds.values() if seconds is not None]
        timing_complete = not legacy and all(finished for _, _, finished in stages) and all(stage_seconds.get(name) is not None for name in STAGES)
        groups = defaultdict(list)
        for input_type, model, cost in receipts:
            groups[input_type,model].append(usd(cost))
        breakdown = []
        for (input_type, model), charges in sorted(groups.items()):
            known = [v for v in charges if v is not None]
            breakdown.append({"provider":"OpenRouter", "model":model, "inputType":input_type,
                              "receipts":len(charges), "reportedRequests":len(known),
                              "knownUsd":float(sum(known)) if known else None})
        known = [usd(cost) for _, _, cost in receipts if cost is not None]
        subtotal = float(sum(known)) if known else None
        partial_history = legacy or bool(untracked)
        if not partial_history and attempts == 0 and not receipts:
            subtotal = 0.0
        full_accounting = subtotal is not None and not partial_history and not missing and len(known) == len(receipts)
        return {
            "timing":{"coverage":"complete" if timing_complete else "partial", "stageSeconds":stage_seconds,
                      "totalRecordedSeconds":sum(durations) if durations else None},
            "providerBreakdown":breakdown, "reportedRequests":len(known), "knownSubtotalUsd":subtotal,
            "providerAccounting":{"coverage":"complete" if full_accounting else "partial",
                                  "attempts":None if partial_history else attempts, "recordedAttempts":attempts, "waveReconciledReceipts":wave_receipts,
                                  "unreceiptedAttempts":None if partial_history else missing, "recordedUnreceiptedAttempts":missing,
                                  "unreceiptedReportedRequests":len(unidentified),
                                  "unreceiptedReportedUsd":float(sum(unidentified)) if unidentified else None,
                                  "totalUsd":subtotal if full_accounting else None},
            "unreceiptedBreakdown":unreceipted_groups, "allInUsd":None,
        }


class RecordingTransport:
    """Keep the installed skill's video prompts, cache, batching and retries intact."""
    def __init__(self, original, ledger, method):
        self.original, self.ledger, self.method = original, ledger, method

    def post(self, url, **kwargs):
        return self.ledger.post(self.original.post, self.method, url, **kwargs)

    def __getattr__(self, name):
        return getattr(self.original, name)


@contextmanager
def record_posts(module, ledger, method):
    # Each generation has its own subprocess. Adapt only these two modules' references to
    # requests, leaving the shared requests package and non-billable receipt lookups untouched.
    previous = module.requests
    module.requests = RecordingTransport(previous, ledger, method)
    try:
        yield
    finally:
        module.requests = previous
