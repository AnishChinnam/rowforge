from rowforge.worker import claim, run_job


def test_graph(account, app):
    def submit(key, parents=""):
        return account.post(
            "/api/jobs",
            files={"file": ("in.csv", "id,name\n1,test\n")},
            headers={"Idempotency-Key": key, "X-Depends-On": parents},
        )

    engine, settings = app.state.engine, app.state.settings
    a, b = [submit(k).json()["id"] for k in ("a", "b")]
    c = submit("c", a + "," + b).json()["id"]
    assert submit("c", a).status_code == 409
    first, second = [claim(engine, settings, w) for w in ("w1", "w2")]
    assert claim(engine, settings, "w3") is None
    run_job(engine, settings, first)
    assert claim(engine, settings, "w3") is None
    run_job(engine, settings, second)
    assert claim(engine, settings, "w3")["id"] == c
    d = submit("d", c).json()["id"]
    assert account.post(f"/api/jobs/{c}/cancel").is_success
    assert claim(engine, settings, "w4") is None
    assert account.get("/api/dead-letters").json()[0]["id"] == d


def test_stream_wakes_waiter():
    import os

    import pytest

    from rowforge.queue import Wakeup

    url = os.getenv("REDIS_TEST_URL")
    if not url:
        pytest.skip("requires test Redis")
    waiter = Wakeup(url)
    sender = Wakeup(url)
    waiter.cursor = sender.client.xadd("rowforge:events", {"kind": "previous"})
    sender.notify("settled")
    sender.client.delete("rowforge:wakeup")
    latest = sender.client.xrevrange("rowforge:events", count=1)[0]
    waiter.wait(0.1)
    assert waiter.cursor == latest[0]
    assert latest[1][b"kind"] == b"settled"
