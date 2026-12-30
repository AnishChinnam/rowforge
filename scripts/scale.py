"""Run real cleaning jobs against deterministic, independently keyed shards."""

import cProfile
import hashlib
import json
import pstats
import sys
import tempfile
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from rowforge.processing import process


def clean(path):
    out = path.with_suffix("")
    rules = dict(trim=True, dedupe=True, required=["id"], numeric=["id"], email=["email"])
    return process(path, out, rules, 100000, 5000, lambda _: None)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        paths = [Path(tmp) / f"s{i}.csv" for i in range(100 if "--10m" in sys.argv else 10)]
        for i, p in enumerate(paths):
            with p.open("w") as f:
                f.write("id,email\n")
                for n in range(i * 100000, (i + 1) * 100000):
                    f.write(f"{n},{'bad' if n % 100 == 0 else 'u@example.org'}\n")
        runs = []
        for workers in [1, 2]:
            start = time.perf_counter()
            with ProcessPoolExecutor(workers) as pool:
                results = list(pool.map(clean, paths))
            elapsed = time.perf_counter() - start
            assert all((r["accepted"], r["rejected"]) == (99000, 1000) for r in results)
            digest = hashlib.sha256()
            for p in paths:
                for file in ["cleaned.csv", "errors.csv"]:
                    digest.update((p.with_suffix("") / file).read_bytes())
            runs.append(
                dict(
                    workers=workers,
                    rows=len(paths) * 100000,
                    seconds=round(elapsed, 3),
                    rows_per_second=round(len(paths) * 100000 / elapsed),
                    sha256=digest.hexdigest(),
                )
            )
        assert runs[0]["sha256"] == runs[1]["sha256"]
        print(json.dumps(runs, indent=2))
        if "--10m" in sys.argv:
            return
        profile = cProfile.Profile()
        profile.runcall(clean, paths[0])
        pstats.Stats(profile).strip_dirs().sort_stats("tottime").print_stats(8)


if __name__ == "__main__":
    main()
