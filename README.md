# Service Pulse

A compact operations dashboard for 30 days of usage across eight services. It has a FastAPI API and a React dashboard with service, date, and text filters, reliability and spend metrics, a daily error-rate chart, an automatic service insight, and CSV export.

## Setup and run

Requires Python 3.10 or newer and Node.js 20.19+ (or 22.12+). Clone the repository and enter its folder:

```sh
git clone https://github.com/VisR14/service_pulse.git
cd service-pulse
```

Create and activate a Python virtual environment, then install the backend requirements and frontend packages.

**Windows PowerShell**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
npm install
```

**macOS / Linux**

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm install
```

Start the API and React dev server together:

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). FastAPI's interactive docs are at [http://localhost:8000/docs](http://localhost:8000/docs). The `/api/usage` endpoint accepts `service`, `from`, `to`, and `q` query parameters. For a production build, run `npm run build`; FastAPI then serves the built React app from port 8000.

## Data decisions

- Removed one exact duplicate payment record for Oct 12 to avoid counting the same usage twice.
- Normalized service identifiers to lowercase, so the Oct 19 `Payments-API` variant is grouped with `payments-api`.
- Left the two missing `p95_ms` measurements out of latency summaries instead of filling them with made-up values.
- Excluded the negative Oct 9 `search` cost from spend totals. It may be a credit or a data error; the source does not say which.
- Latency rollups are request-weighted averages of the daily p95 values. They are useful as directional signals, but are not a recomputed percentile over all requests.

The original dataset is kept as `service-usage.json`; cleanup happens in the loader, so the source rows remain reviewable.

## Checks

Run the focused data handling tests with:

```sh
python -m unittest
```

## One thing I would change

I would ingest request-level histogram buckets (or a mergeable sketch) so the dashboard can calculate a true p95 across a selected period instead of using a weighted average of daily p95 values.
