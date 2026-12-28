# *** בדיקה לשתי הפונקציות החכמות: בניית חדר, וסיכום עם הארת חפץ ***
# להרצה צריך ששרת ה-Node יפעל. שום דבר לא נשמר במסד הנתונים.
from nodes import draft_room, summarize, spotlight
from tracker import UserTracker


def test_draft_room():
    state = {"message": "תבנה חדר: foo, קושי קל, סוג חידה קוד"}
    result = draft_room(state, UserTracker("test_draft_room", "test"))

    assert "draft" in result, result
    room = result["draft"]
    assert room["puzzleType"] == "code"
    assert len(room["puzzles"]) == 4 and room["puzzles"].isdigit()
    assert room["html"].count("data-note=") == len(room["notes"])
    assert "data-puzzle" in room["html"]
    print("draft_room OK:", room["name"], "| notes:", len(room["notes"]))


def test_summary_and_spotlight():
    context = {
        "room_number": 1,
        "notes": ["אם מתג 1 למעלה, אז גם מתג 5 למעלה."],
        "hints": [],
        "visible_ids": ["hit-ext", "hit-note", "hit-sign", "hit-map", "hit-chair"],
    }
    tracker = UserTracker("test_summary", "test")

    summary = summarize({"context": context}, tracker)["summary"]
    assert summary.strip()
    print("summarize OK:", summary)

    result = spotlight({"context": context}, tracker)
    assert result["actions"], result
    assert result["actions"][0]["target"] in context["visible_ids"]
    print("spotlight OK:", result["actions"][0]["target"], "|", result["reply"])


if __name__ == "__main__":
    test_draft_room()
    test_summary_and_spotlight()
