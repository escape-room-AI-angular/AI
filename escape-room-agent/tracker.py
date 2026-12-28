import os
import time
import uuid
import httpx

SERVER = "http://localhost:3000"
PRICE_IN = 0.15
PRICE_OUT = 0.60
DAILY_LIMIT = 20


def agent_headers():
    return {"x-agent-key": os.getenv("AGENT_KEY", "")}


class UserTracker:
    def __init__(self, feature, user_id):
        self.feature = feature
        self.user_id = user_id
        self.trace_id = str(uuid.uuid4())
        self.in_tok = 0
        self.out_tok = 0
        self.model_calls = 0
        self.tool_calls = 0
        self.model = ""
        self.start = time.time()
        self.on_step = None  # *** נוסף: מי שמקבל עדכוני התקדמות ***

    # *** נוסף: מדווח מה הסוכן עושה עכשיו ***
    def step(self, text):
        if self.on_step:
            self.on_step(text)

    def add_response(self, response):
        self.model = response.model
        self.model_calls += 1
        self.in_tok += response.usage.input_tokens
        self.out_tok += response.usage.output_tokens

    def add_tool_call(self):
        self.tool_calls += 1

    def save(self, status, error=None):
        cost = (self.in_tok * PRICE_IN + self.out_tok * PRICE_OUT) / 1_000_000
        row = {
            "trace_id": self.trace_id, "user_id": self.user_id,
            "feature": self.feature, "model": self.model,
            "input_tokens": self.in_tok, "output_tokens": self.out_tok,
            "cost_usd": cost,
            "model_calls": self.model_calls, "tool_calls": self.tool_calls,
            "latency_ms": int((time.time() - self.start) * 1000),
            "status": status, "error_message": error,
        }
        try:
            httpx.post(f"{SERVER}/api/logs", json=row, headers=agent_headers(), timeout=5)
        except httpx.HTTPError:
            pass


def over_quota(user_id):
    try:
        response = httpx.get(f"{SERVER}/api/logs/count/{user_id}", headers=agent_headers(), timeout=5)
        response.raise_for_status()
        return response.json()["count"] >= DAILY_LIMIT
    except httpx.HTTPError:
        return False


