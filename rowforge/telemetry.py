"""Best-effort OTLP JSON export. Never send prompts, rows, user IDs or credentials in spans."""

import json
import logging
import os
import queue
import secrets
import threading
import time
import urllib.parse
import urllib.request

_pending = queue.Queue(128)
_lock = threading.Lock()
_worker = None


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def _send():
    opener = urllib.request.build_opener(NoRedirect)
    while True:
        try:
            with opener.open(_pending.get(), timeout=2) as response:
                response.read(1024)
        except Exception:
            logging.warning("Telemetry delivery failed")
        finally:
            _pending.task_done()


def emit(operation, started, ok, trace=None, parent=None, end=None):
    global _worker
    endpoint = os.getenv("PULSE_TRACES_URL")
    key = os.getenv("PULSE_INGEST_KEY")
    if not endpoint or not key:
        return
    try:
        url = urllib.parse.urlsplit(endpoint)
        if url.scheme != "https" and not (
            url.scheme == "http" and url.hostname in ("127.0.0.1", "localhost", "::1")
        ):
            return
        span = dict(
            name=operation,
            startTimeUnixNano=str(started),
            endTimeUnixNano=str(end or time.time_ns()),
            traceId=trace or secrets.token_hex(16),
            spanId=secrets.token_hex(8),
            status=dict(code=1 if ok else 2),
        )
        if parent:
            span["parentSpanId"] = parent
        resource = dict(attributes=[dict(key="service.name", value=dict(stringValue="rowforge"))])
        data = json.dumps(
            dict(resourceSpans=[dict(resource=resource, scopeSpans=[dict(spans=[span])])])
        ).encode()
        req = urllib.request.Request(
            endpoint, data, {"Authorization": "Bearer " + key, "Content-Type": "application/json"}
        )
        with _lock:
            if _worker is None or not _worker.is_alive():
                _worker = threading.Thread(target=_send, daemon=True)
                _worker.start()
        _pending.put_nowait(req)
        return span["spanId"]
    except Exception:
        logging.warning("Telemetry skipped")
