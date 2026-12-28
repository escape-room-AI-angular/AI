import json  # *** נוסף ***
import queue  # *** נוסף ***
import threading  # *** נוסף ***
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import StreamingResponse  # *** נוסף ***
from pydantic import BaseModel
from agent import run_agent, run_confirm
from tracker import UserTracker, over_quota

app = FastAPI()


class ChatRequest(BaseModel):
    message: str
    page_context: dict
    history: list = []  # *** נוסף: ההודעות הקודמות בצ'אט ***


class ConfirmRequest(BaseModel):
    approval_id: str
    approved: bool
    feedback: str = ""


def run_tracked(feature, user_id, role, action, on_step=None):  # ***
    if role != "admin" and over_quota(user_id):
        raise HTTPException(429, "הגעת למכסה היומית")
    tracker = UserTracker(feature, user_id)
    tracker.on_step = on_step  # ***
    try:
        result = action(tracker)
        tracker.save("ok")
        return result
    except Exception as e:
        tracker.save("error", str(e))
        raise HTTPException(500, "לא הצלחתי, נסו שוב")


@app.post("/chat")
def chat(req: ChatRequest, x_user_id: str = Header(), x_role: str = Header()):
    state = {"message": req.message, "context": req.page_context,
             "user_id": x_user_id, "role": x_role, "history": req.history}  # ***
    return run_tracked("chat", x_user_id, x_role, lambda t: run_agent(state, t))


@app.post("/confirm")
def confirm(req: ConfirmRequest, x_user_id: str = Header(), x_role: str = Header(),
            authorization: str = Header(default="")):
    return run_tracked("confirm", x_user_id, x_role, lambda t: run_confirm(
        req.approval_id, req.approved, req.feedback, x_user_id, authorization, t))


# *** נוסף: הזרמה - שורת JSON לכל שלב, ובסוף התוצאה ***
def stream_tracked(feature, user_id, role, action):
    events = queue.Queue()

    def work():
        try:
            result = run_tracked(feature, user_id, role, action,
                                 lambda text: events.put({"type": "step", "text": text}))
            events.put({"type": "result", "data": result})
        except HTTPException as e:
            events.put({"type": "error", "status": e.status_code, "message": e.detail})
        except Exception as e:
            print("ERROR:", repr(e))
            events.put({"type": "error", "status": 500, "message": "לא הצלחתי, נסו שוב"})

    def lines():
        threading.Thread(target=work, daemon=True).start()
        while True:
            event = events.get()
            yield json.dumps(event, ensure_ascii=False) + "\n"
            if event["type"] != "step":
                break

    return StreamingResponse(lines(), media_type="application/x-ndjson")


@app.post("/chat/stream")
def chat_stream(req: ChatRequest, x_user_id: str = Header(), x_role: str = Header()):
    state = {"message": req.message, "context": req.page_context,
             "user_id": x_user_id, "role": x_role, "history": req.history}  # ***
    return stream_tracked("chat", x_user_id, x_role, lambda t: run_agent(state, t))


@app.post("/confirm/stream")
def confirm_stream(req: ConfirmRequest, x_user_id: str = Header(), x_role: str = Header(),
                   authorization: str = Header(default="")):
    return stream_tracked("confirm", x_user_id, x_role, lambda t: run_confirm(
        req.approval_id, req.approved, req.feedback, x_user_id, authorization, t))
