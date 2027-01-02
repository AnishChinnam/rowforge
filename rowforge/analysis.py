"""Constrained natural language queries over one completed result."""

import csv
import math
import re
import sqlite3
from contextlib import closing
from pathlib import Path

AGGS = {
    "sum": "SUM",
    "total": "SUM",
    "mean": "AVG",
    "average": "AVG",
    "minimum": "MIN",
    "maximum": "MAX",
    "count": "COUNT",
}


def analyze(path: Path, question: str):
    if path.stat().st_size > 8 * 1024 * 1024:
        raise ValueError("Analysis supports results up to 8 MiB. Export larger files first.")
    match = re.fullmatch(
        r"(sum|total|mean|average|minimum|maximum|count) (?:of )?(.+?)(?: by (.+))?",
        question.strip().rstrip("?").casefold(),
    )
    if not match:
        raise ValueError("Try 'count rows' or 'average amount by region'.")
    op, field, group = match.groups()
    with path.open(encoding="utf-8-sig", newline="") as stream, closing(sqlite3.connect(":memory:")) as db:
        reader = csv.reader(stream)
        names = next(reader, [])
        labels = [s.strip().casefold() for s in names]

        def column(label):
            if labels.count(label) != 1:
                raise ValueError("Unknown or ambiguous column. Check the cleaned file headers.")
            return labels.index(label)

        metric = None if op == "count" and field == "rows" else column(field)
        key = column(group) if group else None
        db.execute("CREATE TABLE data(bucket TEXT, value REAL)")
        scanned = 0
        for scanned, row in enumerate(reader, 1):
            if scanned > 100_000 or len(row) != len(names):
                raise ValueError("Expected at most 100,000 rectangular rows.")
            raw = row[metric].strip() if metric is not None else "1"
            try:
                value = None if not raw else 1 if op == "count" else float(raw)
                if value is not None and not math.isfinite(value):
                    raise ValueError
            except ValueError:
                raise ValueError(f"Non-numeric value in cleaned record {scanned}.") from None
            db.execute("INSERT INTO data VALUES (?,?)", (row[key] if group else "All", value))
        db.execute("PRAGMA query_only=ON")
        # No user text or CSV headers become SQL identifiers.
        sql = f"SELECT bucket, {AGGS[op]}(value), COUNT(value) FROM data"
        if group:
            sql += " GROUP BY bucket ORDER BY 2 DESC, bucket LIMIT 21"
        rows = db.execute(sql).fetchall()
        if len(rows) > 20:
            raise ValueError("Choose a grouping with at most 20 categories.")
        if any(v is not None and not math.isfinite(v) for _, v, _ in rows):
            raise ValueError("Aggregate exceeds numeric range.")
        scale = max((abs(v or 0) for _, v, _ in rows), default=0) or 1
        return {
            "sql": sql,
            "records_scanned": scanned,
            "metric": names[metric] if metric is not None else None,
            "group": names[key] if key is not None else None,
            "results": [
                {
                    "label": label if group else "All",
                    "value": v,
                    "observations": count,
                    "bar": "█" * round(abs(v or 0) / scale * 16),
                }
                for label, v, count in rows
            ],
        }
