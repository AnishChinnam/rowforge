"""Bounded schema preview, optional private artifact copy and opt-in cleanup."""

import csv
import os
import re
import time
from itertools import islice
from pathlib import Path

from sqlalchemy import delete, select

from .db import events, jobs


def schema(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        names = next(reader, [])[:100]
        rows = list(islice(reader, 100))

    def infer(i):
        vals = [r[i].strip() for r in rows if len(r) > i and r[i].strip()]
        if not vals:
            return "unknown"
        for kind, pattern in [
            ("email", r"[^@\s]+@[^@\s]+\.[^@\s]+"),
            ("number", r"-?(?:0|[1-9]\d*)(?:\.\d+)?"),
            ("date-like", r"\d{4}-\d\d-\d\d"),
        ]:
            if all(re.fullmatch(pattern, v) for v in vals):
                return kind
        return "text"

    return [{"name": name, "inferred": infer(i)} for i, name in enumerate(names)]


def mirror(directory, job, client=None):
    bucket = os.getenv("ROWFORGE_ARCHIVE_BUCKET")
    if not bucket:
        return
    if client is None:
        import boto3

        client = boto3.client("s3")
    for file in ["cleaned.csv", "errors.csv"]:
        client.upload_file(
            str(directory / file),
            bucket,
            f"{job['user_id']}/{job['id']}/{job['lease_token']}/{file}",
            ExtraArgs={"ServerSideEncryption": "AES256"},
        )


def expire(engine, settings, days, apply=False):
    if days < 1:
        raise ValueError("Retention must be at least one day")
    root = settings.data_dir.resolve()
    with engine.begin() as db:
        query = select(jobs).where(
            jobs.c.status == "completed", jobs.c.finished_at < time.time() - days * 86400
        )
        rows = db.execute(query.with_for_update()).mappings().all()
        if apply:
            for row in rows:
                paths = [
                    Path(row[k]).resolve() for k in ("input_path", "result_path", "errors_path") if row[k]
                ]
                if any(not p.is_relative_to(root) for p in paths):
                    raise ValueError("Invalid path")
                db.execute(delete(events).where(events.c.job_id == row["id"]))
                db.execute(delete(jobs).where(jobs.c.id == row["id"]))
                for p in paths:
                    p.unlink(missing_ok=True)
    return len(rows)


if __name__ == "__main__":
    import sys

    from .config import Settings
    from .db import connect

    settings = Settings.from_env()
    print(expire(connect(settings), settings, int(sys.argv[1]), "--apply" in sys.argv))
