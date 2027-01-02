"""Only run on the disposable GitHub Actions Compose project."""

import csv
import io
import json
import os
import secrets
import subprocess
import time
import uuid

import httpx


def main():
    if os.environ.get("GITHUB_ACTIONS") != "true" or os.environ.get("COMPOSE_PROJECT_NAME") != "recoverydemo":
        raise SystemExit("Use the isolated recovery-demo workflow")
    with httpx.Client(base_url="http://127.0.0.1:8082", timeout=45) as client:
        user = client.post(
            "/api/auth/register",
            json={"email": f"{uuid.uuid4().hex}@example.com", "password": secrets.token_urlsafe(20)},
        ).raise_for_status()
        client.headers["X-CSRF-Token"] = user.json()["csrf"]
        count = 200000
        payload = "id,email,amount\n" + "".join(f"{i},user{i}@example.com,1\n" for i in range(count))
        job = (
            client.post(
                "/api/jobs",
                files={"file": ("demo.csv", payload)},
                data={"rules": json.dumps({"required": ["id"], "email": ["email"]})},
                headers={"Idempotency-Key": "hosted-replay"},
            )
            .raise_for_status()
            .json()
        )
        path = "/api/jobs/" + str(job["id"])
        deadline = time.monotonic() + 120
        killed = None
        prev = None
        while time.monotonic() < deadline:
            state = client.get(path).raise_for_status().json()
            status = (state["status"], state["attempts"], state["processed"])
            if status != prev:
                print(*status, flush=True)
                prev = status
            if state["status"] in ("completed", "failed"):
                break
            if killed is None and 0 < state["processed"] < count:
                print("Interrupting disposable worker with SIGKILL", flush=True)
                subprocess.run(["docker", "compose", "kill", "-s", "SIGKILL", "worker"], check=True)
                killed = time.monotonic()
                subprocess.run(
                    ["docker", "compose", "up", "-d", "--no-deps", "--scale", "worker=2", "worker"],
                    check=True,
                )
            time.sleep(0.15)
        assert killed and state["status"] == "completed" and state["attempts"] == 2
        elapsed = time.monotonic() - killed
        rows = csv.reader(io.StringIO(client.get(path + "/download/cleaned").raise_for_status().text))
        next(rows)
        ids = [int(r[0]) for r in rows]
        missing = len(set(range(count)) - set(ids))
        duplicates = len(ids) - len(set(ids))
        print(f"{len(ids)} rows, {missing} missing, {duplicates} duplicates, recovery {elapsed:.3f}s")
        assert len(ids) == count and missing == duplicates == 0


if __name__ == "__main__":
    main()
