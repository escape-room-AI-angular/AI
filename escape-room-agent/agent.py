import uuid
from nodes import classifier, draft_room, summarize, spotlight
from admin import save_room

PENDING = {}
WAITING = {}  # בקשות לחדר שחסרים בהן פרטים, לפי משתמש


def run_agent(state, tracker):
    previous = WAITING.pop(state["user_id"], None)
    if previous:
        state["message"] = previous + "\n" + state["message"]

    state |= classifier(state, tracker)

    if state["confidence"] < 0.5 or state["category"] == "other":
        return {"reply": "אפשר לבקש ממני בניית חדר או עזרה כשנתקעים.", "actions": []}

    if state["category"] == "build_room":
        if state["role"] != "admin":
            return {"reply": "אין לך הרשאה.", "actions": []}
        state |= draft_room(state, tracker)
        if state.get("missing"):
            WAITING[state["user_id"]] = state["message"]
            return {"reply": state["missing"], "actions": []}
        reply = "הנה החדר. לאשר, או לבקש תיקון?"
    else:
        state |= summarize(state, tracker)
        summary = state["summary"]
        # *** נוסף: אם בסיכום יש ספרה, הוא עלול לגלות את התשובה, ולכן מחליפים אותו ***
        if any(c.isdigit() for c in summary):
            summary = "כבר אספת רמזים בפנקס. כדאי לעבור עליהם שוב ולחפש חפצים שעוד לא נבדקו."
        reply = summary + "\nלהאיר לך חפץ?"

    approval_id = str(uuid.uuid4())
    PENDING[approval_id] = state
    return {"reply": reply, "actions": [], "status": "needs_confirmation",
            "approval_id": approval_id, "draft": state.get("draft")}


# *** שונה: בפונקציה הזו המחיקה del PENDING זזה, כדי שתרוץ רק אחרי הצלחה ***
def run_confirm(approval_id, approved, feedback, user_id, jwt, tracker):
    state = PENDING.get(approval_id)
    if not state or state["user_id"] != user_id:
        return {"reply": "הבקשה לא נמצאה.", "actions": []}

    if state["category"] == "build_room":
        if approved:
            save_room(state["draft"], jwt)
            del PENDING[approval_id]  # *** הועבר לכאן ***
            return {"reply": "החדר נשמר.", "actions": []}
        if feedback:
            state["feedback"] = feedback
            state |= draft_room(state, tracker)
            return {"reply": "תיקנתי. לאשר?", "actions": [], "status": "needs_confirmation",
                    "approval_id": approval_id, "draft": state["draft"]}
    elif approved:
        del PENDING[approval_id]  # *** הועבר לכאן ***
        return spotlight(state, tracker)

    del PENDING[approval_id]  # *** הועבר לכאן ***
    return {"reply": "בוטל.", "actions": []}
