import time
import uuid
import json
import os
from datetime import date

PRICE_IN = 0.15
PRICE_OUT = 0.60
DAILY_LIMIT = 20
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
        os.makedirs("logs", exist_ok=True)
        with open(f"logs/{date.today()}.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

def over_quota(user_id):
    path = f"logs/{date.today()}.jsonl"
    if not os.path.exists(path):
        return False
    with open(path, encoding="utf-8") as f:
        count = sum(1 for line in f if json.loads(line)["user_id"] == user_id)
    return count >= DAILY_LIMIT

