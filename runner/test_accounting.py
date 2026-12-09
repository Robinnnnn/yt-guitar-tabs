"""Exercise request accounting and crash/resume timing without an external connection."""
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

from accounting import DECISIONS, Ledger, STAGES


class AccountingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.job = Path(self.temp.name)

    def test_wave_reconciliation_is_atomic_idempotent_and_preserves_unassigned_positions(self):
        ledger = Ledger(self.job)
        model = "test-glm"
        with ledger.db() as db:
            db.executemany("INSERT INTO attempts(input,model,receipt,http_status) VALUES ('fretboard-crops',?,?,?)",
                           [(model,"anchor",200),(model,None,None),(model,None,None)])
            ledger.receipt(db,"anchor","fretboard-crops",model,.01)
        charges={"external-a":".009","external-b":".012"}
        keys=["candidate-z","candidate-x"]
        with self.assertRaises(ValueError):
            ledger.settle_review_wave(model,"wrong",charges,keys)
        self.assertIsNone(ledger.second_review_spend())
        ledger.settle_review_wave(model,"anchor",charges,keys)
        ledger.settle_review_wave(model,"anchor",dict(reversed(list(charges.items()))),list(reversed(keys)))
        self.assertEqual(float(ledger.second_review_spend()),.031)
        summary=ledger.summary()["providerAccounting"]
        self.assertEqual((summary["totalUsd"],summary["recordedAttempts"],summary["unreceiptedAttempts"],
                          summary["waveReconciledReceipts"]),(.031,3,0,2))
        groups=ledger.reconciled_review_items()
        self.assertEqual(set(groups),set(keys))
        self.assertEqual(len(set(groups.values())),1)
        with ledger.db() as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM attempts WHERE receipt IS NULL").fetchone()[0],2)
        with self.assertRaises(ValueError):
            ledger.settle_review_wave(model,"anchor",{**charges,"external-a":".05"},keys)
        self.assertEqual(float(ledger.second_review_spend()),.031)

    def send(self, ledger, input_type, body, status=200):
        response = Mock(status_code=status)
        response.json.return_value = body
        ledger.post(lambda *args, **kwargs: response, input_type, DECISIONS,
                    headers={"Authorization":"Bearer offline-secret"},
                    json={"model":"model-one", "state":["private fixture"]})

    def test_all_attempts_and_receipts_deduplicated_across_resumes(self):
        ledger = Ledger(self.job)
        self.send(ledger, "video", {"error":{"message":"private refusal"}, "usage":{"cost":.0001}}, status=402)
        self.send(ledger, "three-frames", {"id":"first","model":"model-one","usage":{"cost":.0123}})
        self.send(ledger, "three-frames", {"id":"first","model":"model-one","usage":{"cost":.0123}})
        ledger = Ledger(self.job)
        self.send(ledger, "three-frames", {"id":"second","model":"model-two"})
        ledger.record_saved([{"request_id":"first","inputType":"three-frames","model":"model-one","cost_usd":.0123}])
        self.assertIsNone(ledger.prices()["second"])
        ledger.set_prices({"second":.0008})
        summary = ledger.summary()
        self.assertEqual(summary["knownSubtotalUsd"], .0131)
        self.assertEqual(summary["reportedRequests"], 2)
        self.assertEqual(summary["providerAccounting"]["attempts"], 4)
        self.assertEqual(summary["providerAccounting"]["unreceiptedAttempts"], 1)
        self.assertIsNone(summary["providerAccounting"]["totalUsd"])
        self.assertEqual(summary["providerAccounting"]["unreceiptedReportedUsd"], .0001)
        self.assertEqual([r["model"] for r in summary["providerBreakdown"]], ["model-one","model-two"])
        self.assertEqual([r["receipts"] for r in summary["providerBreakdown"]], [1,1])
        disk = ledger.path.read_bytes()
        for private in (b"offline-secret", b"private fixture", b"private refusal"):
            self.assertNotIn(private, disk)

    def test_stage_time_accumulates_on_resume_and_excludes_downtime(self):
        ledger = Ledger(self.job)
        for stage in STAGES:
            with patch("accounting.time.monotonic", side_effect=[10,12]), ledger.stage(stage):
                pass
        with patch("accounting.time.monotonic", side_effect=[5010,5013]), Ledger(self.job).stage("export"):
            pass
        self.send(ledger,"video",{"id":"response-1","usage":{"cost":.002}})
        report = ledger.summary()
        self.assertEqual(report["timing"]["coverage"], "complete")
        self.assertEqual(report["timing"]["totalRecordedSeconds"], 11)
        self.assertEqual(report["timing"]["stageSeconds"]["export"], 5)
        self.assertEqual(report["providerAccounting"]["totalUsd"], .002)
        self.assertIsNone(report["allInUsd"])
        # A hard-stopped process has a persisted last heartbeat and no clean stage boundary.
        with ledger.db() as db:
            db.execute("INSERT INTO stages(stage,seconds) VALUES ('visualReview',7)")
        with patch("accounting.time.monotonic", side_effect=[9000,9004]), Ledger(self.job).stage("visualReview"):
            pass
        after = ledger.summary()["timing"]
        self.assertEqual((after["coverage"], after["totalRecordedSeconds"]), ("partial",22))

    def test_earlier_job_reports_missing_history_and_prices(self):
        (self.job / "work").mkdir()
        ledger = Ledger(self.job)
        ledger.record_saved([{"request_id":"old","model":"actual-model","cost_usd":None}])
        report = ledger.summary()
        self.assertEqual(report["timing"]["coverage"],"partial")
        self.assertIsNone(report["timing"]["totalRecordedSeconds"])
        self.assertIsNone(report["providerAccounting"]["attempts"])
        self.assertIsNone(report["providerAccounting"]["totalUsd"])
        self.assertIsNone(report["knownSubtotalUsd"])
        self.assertEqual(report["providerBreakdown"][0]["reportedRequests"],0)
