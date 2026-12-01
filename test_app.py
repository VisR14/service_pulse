import json
import tempfile
import unittest
from pathlib import Path

from app import build_payload, get_usage, load_usage, summarize


class UsageDataTests(unittest.TestCase):
    def test_source_cleanup_deduplicates_and_normalizes_service(self):
        rows = load_usage()
        self.assertEqual(len(rows), 240)
        self.assertIn("payments-api", {row["service"] for row in rows})
        self.assertNotIn("Payments-API", {row["service"] for row in rows})

    def test_summary_ignores_missing_latency_and_negative_spend(self):
        result = summarize([
            {"requests": 100, "errors": 5, "p95_ms": None, "cost_usd": 12},
            {"requests": 300, "errors": 3, "p95_ms": 100, "cost_usd": -4},
        ])
        self.assertEqual(result["requests"], 400)
        self.assertEqual(result["errors"], 8)
        self.assertEqual(result["p95_ms"], 100)
        self.assertEqual(result["spend_usd"], 12)

    def test_filters_are_applied_before_rollup(self):
        rows = [
            {"date": "2026-10-01", "service": "auth-api", "region": "ap-south-1", "requests": 100, "errors": 2, "p95_ms": 90, "cost_usd": 1},
            {"date": "2026-10-02", "service": "payments-api", "region": "ap-south-1", "requests": 300, "errors": 6, "p95_ms": 120, "cost_usd": 2},
        ]
        payload = build_payload(rows, service="payments-api", start="2026-10-02")
        self.assertEqual(payload["summary"]["requests"], 300)
        self.assertEqual([item["service"] for item in payload["services"]], ["payments-api"])

    def test_fastapi_endpoint_returns_filtered_payload(self):
        payload = get_usage(service="payments-api", start="2026-10-12", end="2026-10-12")
        self.assertEqual(payload["summary"]["requests"], 92895)
        self.assertEqual(payload["services"][0]["service"], "payments-api")


if __name__ == "__main__":
    unittest.main()
