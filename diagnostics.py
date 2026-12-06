"""Bounded diagnostic metadata. Never pass model inputs, outputs or exception messages here."""
import contextvars
import time
from contextlib import contextmanager

current = contextvars.ContextVar('diary_trace_marks', default=None)
STAGES = {
    'voice': {'mic_ready','first_frame','ws_open','service_ready','upstream_ms','upstream_ready','upstream_audio','upstream_text','upstream_end','first_sent','first_text','stop','text_applied'},
    'chat': {'http_sent','http_received','displayed','server_start','model_ms'},
    'summary': {'http_sent','http_received','draft_saved','server_start','compact_ms','compact_fallback','generate_1_ms','generate_2_ms','validate_1_ms','validate_2_ms','retry','turns','json_errors','citation_errors','schema_errors'},
}
OUTCOMES = {'pending','ok','cancelled','unsupported','permission','microphone','silence','short','socket',
            'upstream','connect_timeout','finish_timeout','partial','no_text','network','quota','invalid',
            'service','format','storage','unknown','left'}

@contextmanager
def timed(stage):
    marks = current.get()
    if marks is None:
        yield
        return
    start = time.monotonic()
    try:
        yield
    finally:
        marks[stage] = min(600000, round((time.monotonic()-start)*1000))

def mark(stage, value=1):
    marks = current.get()
    if marks is not None:
        marks[stage] = value
