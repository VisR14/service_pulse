"""FastAPI service and production static-file host for Service Pulse."""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "service-usage.json"
DIST_PATH = ROOT / "dist"

app = FastAPI(title="Service Pulse API", version="1.0.0")
if (DIST_PATH / "assets").exists():
    app.mount("/assets", StaticFiles(directory=DIST_PATH / "assets"), name="assets")


def load_usage(path: Path = DATA_PATH) -> list[dict]:
    """Load source rows, normalize service IDs, and remove exact re-ingestions."""
    with path.open(encoding="utf-8") as source:
        source_rows = json.load(source)

    cleaned = []
    seen = set()
    for original in source_rows:
        row = dict(original)
        row["service"] = row["service"].strip().lower()
        identity = tuple(sorted(row.items()))
        if identity in seen:
            continue
        seen.add(identity)
        cleaned.append(row)
    return cleaned


def filtered_rows(rows: list[dict], service: str = "all", start: str = "", end: str = "", query: str = "") -> list[dict]:
    service = service.strip().lower()
    query = query.strip().lower()
    return [
        row for row in rows
        if (service in ("", "all") or row["service"] == service)
        and (not start or row["date"] >= start)
        and (not end or row["date"] <= end)
        and (not query or query in row["service"] or query in row["region"].lower())
    ]


def summarize(rows: list[dict]) -> dict:
    requests = sum(row["requests"] for row in rows)
    errors = sum(row["errors"] for row in rows)
    valid_latency = [row for row in rows if isinstance(row.get("p95_ms"), (int, float)) and row["p95_ms"] >= 0]
    latency_weight = sum(row["requests"] for row in valid_latency)
    spend = sum(row["cost_usd"] for row in rows if isinstance(row.get("cost_usd"), (int, float)) and row["cost_usd"] >= 0)
    return {
        "requests": requests,
        "errors": errors,
        "error_rate": errors / requests if requests else 0,
        "spend_usd": round(spend, 2),
        # This weighted average is directional; daily p95s cannot be merged into
        # a true percentile without the underlying histogram or request data.
        "p95_ms": round(sum(row["p95_ms"] * row["requests"] for row in valid_latency) / latency_weight, 1) if latency_weight else None,
        "latency_rows": len(valid_latency),
        "rows": len(rows),
    }


def build_payload(rows: list[dict], service: str = "all", start: str = "", end: str = "", query: str = "") -> dict:
    selected = filtered_rows(rows, service, start, end, query)
    by_day: dict[str, list[dict]] = defaultdict(list)
    by_service: dict[str, list[dict]] = defaultdict(list)
    for row in selected:
        by_day[row["date"]].append(row)
        by_service[row["service"]].append(row)
    daily = []
    for day in sorted(by_day):
        item = summarize(by_day[day])
        item["date"] = day
        daily.append(item)
    services = []
    for name, service_rows in sorted(by_service.items()):
        item = summarize(service_rows)
        item.update({"service": name, "region": service_rows[0]["region"], "days": len({r["date"] for r in service_rows})})
        services.append(item)
    dates = sorted({row["date"] for row in rows})
    return {
        "summary": summarize(selected),
        "daily": daily,
        "services": services,
        "service_options": sorted({row["service"] for row in rows}),
        "range": {"min": dates[0] if dates else None, "max": dates[-1] if dates else None},
        "filters": {"service": service or "all", "from": start, "to": end, "q": query},
    }


@app.get("/api/usage")
def get_usage(
    service: Annotated[str, Query()] = "all",
    start: Annotated[str, Query(alias="from")] = "",
    end: Annotated[str, Query(alias="to")] = "",
    q: Annotated[str, Query()] = "",
):
    """Return filtered service, daily, and overall rollups."""
    return build_payload(load_usage(), service, start, end, q)


@app.get("/")
def index():
    if (DIST_PATH / "index.html").exists():
        return FileResponse(DIST_PATH / "index.html")
    return {"message": "Service Pulse API is running. Start the React dev server with npm run dev."}
