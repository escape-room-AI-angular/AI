import uuid
from nodes import classifier, draft_room, summarize, spotlight
from admin import save_room

PENDING = {}


def run_agent(state, tracker):
    state |= classifier(state, tracker)

    if state["confidence"] < 0.5 or state["category"] == "other":
        return {"reply": "אפשר לבקש ממני בניית חדר או עזרה כשנתקעים.", "actions": []}

    if state["category"] == "build_room":
        if state["role"] != "admin":
            return {"reply": "אין לך הרשאה.", "actions": []}
        state |= draft_room(state, tracker)
        if state.get("missing"):
            return {"reply": state["missing"], "actions": []}
        reply = "הנה החדר. לאשר, או לבקש תיקון?"
    else:
        state |= summarize(state, tracker)
        reply = state["summary"] + "\nלהאיר לך חפץ?"

    approval_id = str(uuid.uuid4())
    PENDING[approval_id] = state
    return {"reply": reply, "actions": [], "status": "needs_confirmation",
            "approval_id": approval_id, "draft": state.get("draft")}



def run_confirm(approval_id, approved, feedback, user_id, jwt, tracker):
    state = PENDING.get(approval_id)
    if not state or state["user_id"] != user_id:
        return {"reply": "הבקשה לא נמצאה.", "actions": []}
    del PENDING[approval_id]

    if state["category"] == "build_room":
        if approved:
            save_room(state["draft"], jwt)
            return {"reply": "החדר נשמר.", "actions": []}
        if feedback:
            state["feedback"] = feedback
            state |= draft_room(state, tracker)
            PENDING[approval_id] = state
            return {"reply": "תיקנתי. לאשר?", "actions": [], "status": "needs_confirmation",
                    "approval_id": approval_id, "draft": state["draft"]}
    elif approved:
        return spotlight(state, tracker)

    return {"reply": "בוטל.", "actions": []}


if __name__ == "__main__":
    from tracker import UserTracker

    test_state = {"message": "I am stuck", "role": "player", "user_id": "bar",
                  "context": {"room_number": 1, "notes": [], "hints": [],
                              "visible_ids": ["hit-note", "hit-map"]}}
    first = run_agent(test_state, UserTracker("foo", "bar"))
    print(first)
    print(run_confirm(first["approval_id"], True, "", "bar", "", UserTracker("foo", "bar")))