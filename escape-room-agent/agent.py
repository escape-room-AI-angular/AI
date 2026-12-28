import uuid
from nodes import classifier, draft_room, summarize, spotlight, say  # ***
from admin import save_room

PENDING = {}
WAITING = {}  # בקשות לחדר שחסרים בהן פרטים, לפי משתמש


def run_agent(state, tracker):
    previous = WAITING.pop(state["user_id"], None)
    if previous:
        state["message"] = previous + "\n" + state["message"]

    state |= classifier(state, tracker)

    if state["confidence"] < 0.5 or state["category"] == "other":
        return {"reply": say("The request is off topic. You can build a room or help a stuck player.",
                             tracker, "אפשר לבקש ממני בניית חדר או עזרה כשנתקעים."), "actions": []}  # ***

    if state["category"] == "build_room":
        if state["role"] != "admin":
            return {"reply": say("The user is not allowed to build rooms.", tracker,
                                 "אין לך הרשאה."), "actions": []}  # ***
        state |= draft_room(state, tracker)
        if state.get("failed"):  # *** לא יצאה חידה פתירה ***
            return {"reply": say("Building a room with a solvable riddle failed. Ask to try again.", tracker,
                                 "לא הצלחתי לבנות חידה תקינה, נסו שוב."), "actions": []}
        if state.get("missing"):
            WAITING[state["user_id"]] = state["message"]
            return {"reply": state["missing"], "actions": []}
        reply = say("The new room draft is ready. Ask to approve it or to request a change.",
                    tracker, "הנה החדר. לאשר, או לבקש תיקון?")  # ***
    else:
        state |= summarize(state, tracker)
        summary = state["summary"]
        # *** נוסף: אם בסיכום יש ספרה, הוא עלול לגלות את התשובה, ולכן מחליפים אותו ***
        if any(c.isdigit() for c in summary):
            summary = say("The player collected clues. Suggest reading them again and checking more objects.",
                          tracker, "כבר אספת רמזים בפנקס. כדאי לעבור עליהם שוב.")  # ***
        reply = summary + "\n" + say("Ask the player whether to highlight an object in the room.",
                                     tracker, "להאיר לך חפץ?")  # ***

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
            return {"reply": say("The room was saved.", tracker, "החדר נשמר."), "actions": []}  # ***
        if feedback:
            state["feedback"] = feedback
            result = draft_room(state, tracker)
            if "draft" not in result:  # *** התיקון נכשל: הטיוטה הקודמת נשארת ***
                return {"reply": say("Fixing the room failed. The previous draft is kept. Ask to approve or try again.",
                                     tracker, "התיקון לא הצליח. הטיוטה הקודמת נשארה."),
                        "actions": [], "status": "needs_confirmation",
                        "approval_id": approval_id, "draft": state["draft"]}
            state |= result
            return {"reply": say("The room draft was fixed. Ask to approve it.", tracker, "תיקנתי. לאשר?"),  # ***
                    "actions": [], "status": "needs_confirmation",
                    "approval_id": approval_id, "draft": state["draft"]}
    elif approved:
        result = spotlight(state, tracker)
        del PENDING[approval_id]  # *** נמחק רק אחרי שההארה הצליחה ***
        return result

    del PENDING[approval_id]  # *** הועבר לכאן ***
    return {"reply": say("The pending action was cancelled.", tracker, "בוטל."), "actions": []}  # ***
