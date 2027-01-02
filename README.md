# RowForge

[![Tests](https://github.com/AnishChinnam/rowforge/actions/workflows/tests.yml/badge.svg)](https://github.com/AnishChinnam/rowforge/actions/workflows/tests.yml)

[Try the CSV editor](https://anishchinnam.github.io/rowforge/) · [Walkthrough](docs/walkthrough.mp4) · [10M-row benchmark](docs/scale-10m.json) · [Architecture](docs/ARCHITECTURE.md)

## Recovery and throughput

[Watch the hosted Compose run](https://github.com/AnishChinnam/rowforge/actions/workflows/recovery.yml). Open a run, select replay and expand the interruption step. GitHub hosts PostgreSQL, Redis, the API and workers only for the run. The workflow destroys its disposable volumes afterward.

[Verified Compose run](https://github.com/AnishChinnam/rowforge/actions/runs/53238047729) · [Driver](scripts/compose_recovery.py)

The hosted run last reported 16,500 rows before SIGKILL. Two workers competed for the expired lease. Attempt two finished with **200,000 rows, 0 missing IDs, 0 duplicates**. Recovery took **16.941 s** from the end of the kill command to observed completion, including worker startup and a 15-second lease policy. ID validation ran afterward. The local SQLite experiment below uses a two-second lease and a different machine and input. These timings cannot isolate database performance.

[200,000-row recovery run](docs/recovery-200k.json) · [Script](scripts/verify_recovery.py)

Run `RECOVERY_ROWS=200000 python -m scripts.verify_recovery`. At the default row limit, the last poll showed 750 processed rows before SIGKILL. Two contenders recovered the job on attempt two in **4.485 s**, including lease expiry. Comparing IDs with the full input range found **0 missing and 0 duplicate IDs**. This was a single local SQLite test. A 500,000-row request exceeded the default upload limit.

Separate [10-million-row local benchmark](docs/scale-10m.json), with identical output hashes.

```text
Workers   Rows per second
1         ███████████████████                    189,582
2         █████████████████████████████████████  373,978
```

```mermaid
flowchart LR
    Upload --> Key{Account + key}
    Key -->|same request| Existing[Return existing job]
    Key -->|different payload| Conflict[HTTP 409]
    Key -->|new| SQL[(SQL job)]
    SQL -. wake-up hint .-> Redis
    SQL --> Lease[Worker claims lease]
    Lease -->|worker killed| Expiry[Lease expires]
    Expiry -->|restart from row one| SQL
    Lease -->|current owner commits| Export[Download]
```

**Worker failure.** In the [SQLite recovery run](docs/recovery.json), the worker died after 500 rows. Two replacements competed for the job. Attempt 2 produced all 50,000 rows with zero duplicate IDs in 3.091 seconds, including the lease wait. [Reproduce the test](scripts/verify_recovery.py).

**Duplicate upload.** The [idempotency tests](tests/test_pipeline.py) check that replaying the same request returns the original job ID and that changing the content under the same key returns HTTP 409.

[Browser tool](docs/public-tool.md) · [Million-row benchmark](docs/scale.md)

**A private CSV processing workspace with durable jobs, recoverable workers, and downloadable validation reports.**

Upload a UTF-8 CSV, choose required/email/numeric columns, and get a cleaned dataset plus a row-level error report. Processing happens in a separate worker process. Restarting the API doesn't erase work; an interrupted worker's lease expires and another worker restarts the file safely.

## Get the project

```sh
git clone https://github.com/AnishChinnam/rowforge.git
cd rowforge
```

If you already have the project on this Mac, use `cd ~/Desktop/rowforge` instead.

## Run on your Mac

Python 3.11+ is required. This mode uses SQLite and starts the API and a separate worker together; no Docker or Redis is required.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.lock
python -m pip install -e . --no-deps
python -m rowforge demo
```

Open **http://127.0.0.1:8082**. Create a local account (any valid-format email and a password of at least 10 characters). There is no email delivery. Click **Try sample data** to validate a generated 5,100-row customer CSV. All rows are synthetic; results are actually computed, not prefilled. The sample validates `email` and `amount`, requires customer IDs/names/emails, trims whitespace, and removes identical valid rows.

Leave the command running. Ctrl+C stops both processes. Your account, files, and job history remain in `data/`. On later runs, use `.venv/bin/python -m rowforge demo` directly. No sample password or backdoor account is built in.

On macOS, you can also double-click **Start RowForge.command** inside the project folder. A browser-tested sample account may already be signed in on this computer; you can sign out and create your own account.

## PostgreSQL + Redis + multiple workers

Install Docker with Compose support, then:

```sh
docker compose up --build -d --scale worker=2
docker compose logs -f api worker
```

Open the same address, **http://127.0.0.1:8082**. Stop the local demo first to free the port. This stack uses PostgreSQL 17, Redis 7, an API container, and two worker containers. A one-shot init service creates the schema before API/workers start. Database and file volumes persist across `docker compose down`. Do not use `down -v` unless you intend to remove those data volumes.

Compose binds only to loopback. Its default database password is explicitly for local development. For a remote deployment, provide a strong `POSTGRES_PASSWORD`, TLS termination, `COOKIE_SECURE=1`, reverse-proxy upload/rate limits, database backups, and a shared durable file volume. Workers and API must see identical file paths. The current implementation is intended for a single host with a shared filesystem; it is not an S3-backed multi-region service.

## What it demonstrates

- **Durable job state:** PostgreSQL (or SQLite demo) stores uploads, status, attempts, progress, and events.
- **Atomic claiming:** compare-and-swap UPDATEs allow one worker to acquire a job; every claim gets a new random token.
- **Lease recovery:** heartbeats extend a 15-second lease. A crashed worker's job becomes eligible again after expiry.
- **Fenced publication:** an unexpired matching token is required to publish. Every attempt writes into a separate directory; stale workers cannot overwrite the winner's files.
- **Retries:** transient processing/storage errors use bounded exponential delays and a three-attempt budget. Invalid CSVs fail immediately. Failed and cancelled jobs can be retried manually.
- **Idempotent uploads:** a per-account unique key and file/rule fingerprint prevent duplicate jobs when a request is repeated. Reusing a key for different content returns 409.
- **Tenant isolation:** every job read, mutation, and download checks the authenticated owner. Passwords use salted PBKDF2; session cookies are HttpOnly with CSRF-protected mutations.
- **Auditable results:** processed = accepted + rejected + duplicates, with line-numbered validation errors and a job event trail. Preview cleaned or rejected rows directly in the dashboard before downloading.
- **Atomic admission control:** per-account locking keeps concurrent uploads and manual retries within the 20-active-job limit; idempotent replays still succeed at capacity.

### Redis has a deliberately limited role

Redis holds a short-lived wake-up hint. Workers poll PostgreSQL for durable work; Redis is **not** the authoritative queue. Lost hints, Redis outages, or an API crash after DB commit do not lose jobs. This avoids a database/queue dual-write correctness problem. It trades at most roughly one second of idle discovery latency for simpler recovery. There is no claim of exactly-once execution: attempts can repeat, while final result publication is fenced.

## Customer onboarding: column mapping

In **New pipeline**, enter one `source => destination` mapping per line, for example:

```text
Customer Number => customer_id
Email Address => email
```

Use destination names in required/email/numeric rules. Unmapped columns remain in the output, in their original order. Mappings rename columns only; they do not infer meanings, drop fields, or change values. Missing source columns and destination collisions fail safely without publishing a result. Mapping rules are saved with each job and participate in idempotency checks.

API rules example:

```json
{"mapping": {"Customer Number": "customer_id", "Email Address": "email"}, "required": ["customer_id"], "email": ["email"]}
```

Try `examples/customer-onboarding.csv` with these mappings. It contains six synthetic records: three accepted, two rejected, and one duplicate when these rules and the default trim/dedupe options are used. See [the pilot plan](docs/PILOT_PLAN.md) for the commercial validation work that remains.

## Validation behavior

- Comma-delimited UTF-8, with optional BOM. Up to 10 MiB, 200,000 data rows, and 100 columns.
- Column names are trimmed, must be nonempty/unique, and are case-sensitive.
- Required rules demand a nonblank value; email rules check a basic format, not deliverability; numeric rules require a finite decimal.
- Blank email/numeric values are allowed unless also required.
- Exact-row deduplication happens **after** trimming and validation. Invalid duplicate rows each remain in the error report.
- Source line numbers refer to CSV parser line positions (multiline quoted rows may span physical lines).
- Formula-like strings in downloaded CSVs are prefixed with an apostrophe so opening them in a spreadsheet does not execute them. This also prefixes negative numeric strings; the UI does not silently claim byte-for-byte numeric preservation.
- Progress is approximate input-byte progress, capped at 95% until publication, not a precomputed percentage of rows.

## Verification

```sh
python -m pytest -q
ruff check rowforge tests scripts
python scripts/verify_recovery.py
```

The recovery script uses an isolated temporary database. It uploads 50,000 rows, kills a real worker after processing starts, launches two replacement workers, waits for lease expiry, and checks that exactly 50,000 unique output IDs are published. It writes measured results to `output/recovery-report.json`. It does not touch your workspace or generate fictional throughput numbers.

Tests cover authentication, CSRF, account isolation, idempotency, validation, formula safety, cancellation, concurrent claiming, lease recovery, stale-worker fencing, retry delays, heartbeat extension, and row limits. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/INTERVIEW.md](docs/INTERVIEW.md).

## API

Interactive reference: **http://127.0.0.1:8082/docs**.

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/register`, `/api/auth/login` | Create account or session |
| `GET /api/me` | Current account and CSRF token |
| `POST /api/logout` | Revoke session |
| `POST /api/jobs` | Multipart CSV + JSON rules; `Idempotency-Key` required |
| `GET /api/jobs`, `/api/jobs/{id}` | Owner's jobs, progress, and events |
| `POST /api/jobs/{id}/cancel`, `/retry` | Cancel or retry an eligible job |
| `GET /api/jobs/{id}/download/cleaned`, `/errors` | Download published results |
| `GET /api/jobs/{id}/preview/cleaned`, `/errors` | Private, bounded result previews |
| `GET /api/sample`, `/health` | Synthetic sample / DB health |

Mutations after authentication require the `X-CSRF-Token` returned at login or `/api/me`. All result downloads require the same session cookie. The health endpoint verifies database connectivity; it does not assert that a worker is currently alive or that Redis is healthy.

## Scope

Portfolio software, developed with AI assistance. No email verification, password reset, SSO, schema migration framework or multi-region coordination. Auth throttling is modest DB-backed per-IP/email accounting, not a replacement for edge-level abuse prevention. The 20-active-job limit is serialized per account across uploads and retries. Inactive/orphaned attempt files after a hard kill may require operator cleanup. Do not present it as a production service handling customer data.

GitHub Actions runs Python 3.11/3.12/3.13 checks, real PostgreSQL/Redis integration tests, and a complete Docker Compose smoke test with two workers. [Verified passing run](https://github.com/AnishChinnam/rowforge/actions/runs/40411211056). This is a source repository, not a publicly hosted application.

See [docs/VALIDATION.md](docs/VALIDATION.md) for the actual local checks and service-testing limitations.

## Interactive interface

Drop a local CSV and click **Review rows** to open AG Grid Community. Edits update validation and the export. Sorting and filtering affect only the preview. The editor loads on demand.

The opening scene uses finite Web Animations and native scrolling with no continuous JavaScript render loop. Reduced motion skips the entrance effects. Rebuild the checked-in browser bundles from the repository root with `npm ci && npm run build:effects`. Source files live in `effects/`. [Library notices](rowforge/static/frontend-notices.txt)

### Scale and lifecycle

Run `python scripts/scale.py --10m` to reproduce the [10 million row benchmark](docs/scale-10m.json). One worker took 52.748 s and two took 26.740 s on 100 independent 100,000-row shards. Output hashes matched. This measures processing and excludes input generation, network and database scheduling.

GET /api/jobs/{job_id}/schema suggests types from the first 100 records without changing the file. ROWFORGE_QUOTA_BYTES caps stored input bytes per user. ROWFORGE_UPLOAD_BYTES and ROWFORGE_ROWS control individual limits. Above 200,000 configured rows the dedupe index spills to a temporary SQLite database.

With boto3 installed, ROWFORGE_ARCHIVE_BUCKET enables S3 copies of worker outputs using attempt-specific prefixes. Use a private bucket with a lifecycle rule for stale attempts. Local storage is still required. Schedule `python -m rowforge.storage 30` to count completed jobs older than 30 days. Adding --apply removes those jobs, history and their local input and result files. Configure backups first. No retention command is enabled by default.

### Dependency workflows and recovery

In the authenticated app, upload a CSV and select up to 16 existing jobs as prerequisites. The workflow view updates as jobs finish. Each step processes its own CSV. Dependencies control execution order, without copying earlier outputs. The static sample editor runs entirely in the browser and has no worker queue.

API clients can send a comma-separated X-Depends-On list on POST /api/jobs. Dependencies form part of the idempotency fingerprint. Only existing jobs in the same account can be selected. Edges are immutable, so a new job cannot introduce a cycle. Workers claim a child only after every parent completes. A failed or cancelled prerequisite moves blocked children into the failed state during polling. GET /api/dead-letters lists the latest 100 failed jobs for the account. Retry the parent first, then requeue the child with POST /api/jobs/{id}/retry. Failed jobs stay in the jobs table with their audit trail.

REDIS_URL enables a bounded Redis Stream (rowforge:events) for upload and worker notifications. Idle workers block on XREAD and poll SQL after a timeout. Redis events can be lost or duplicated. SQL leases and conditional publication remain authoritative. Start multiple workers with `python -m rowforge worker` using shared storage and a shared database.

Set PULSE_TRACES_URL to the private PulseCheck /v1/traces endpoint and PULSE_INGEST_KEY in both the API and workers to correlate queue and processing spans by job ID. No CSV fields or filenames are exported. The in-process export queue is best effort.

## Ask about a cleaned CSV

In the authenticated API docs, try GET `/api/jobs/{job_id}/analysis` with `question=average amount by region` on a completed job. The response includes the SQL, column mapping, row count, grouped values, observation counts, magnitude bars and a link to the source CSV.

The parser supports count rows, count, total, sum, average, mean, minimum and maximum with an optional group. It compiles those phrases into a fixed read-only SQLite query over the selected columns. Empty numeric cells are excluded. Non-numeric values fail explicitly. Numeric calculations use floating point. Limits are 8 MiB, 100,000 records and 20 groups. No data goes to a model provider.
