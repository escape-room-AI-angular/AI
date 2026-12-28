from openai_client import client, MODEL
from prompts import BUILD_ROOM_PROMPT, SUMMARY_PROMPT, SPOTLIGHT_PROMPT,CLASSIFIER_PROMPT, REPLY_PROMPT, SOLVER_PROMPT, DRAW_PROMPT, SWITCH_PROMPT, STORY_PROMPT
from user import GET_ROOM_CLUES_TOOL, highlight_tool
from tools import run_tool, CLIENT_TOOLS
from structured_output import RoomContent, SwitchRiddle, Story  # ***
from admin import GET_ROOMS_TOOL
from tools import run_tool
import json
import re
import ast  # ***
import itertools  # ***
import random  # ***
from structured_output import ClassifierOutput



RECENT_REPLIES = []  # *** תשובות אחרונות, כדי שלא יחזרו ***


# *** נוסף: מנקה מהתשובה של המודל סוגריים, כותרות וסימני עיצוב ***
def clean_text(text):
    text = text.strip()
    if text.startswith("```"):
        text = text.strip("`").removeprefix("json").strip()
    try:
        data = json.loads(text)
        if isinstance(data, dict):
            text = " ".join(str(value) for value in data.values())
    except ValueError:
        pass
    # *** שורה עם קישור נמחקת, כדי שלא יוצגו קישורים שהמודל המציא ***
    lines = [line for line in text.splitlines()
             if not line.startswith("#") and "http" not in line and "www." not in line]
    return "\n".join(lines).replace("**", "").strip()


# *** נוסף: המודל מנסח בעצמו את ההודעה. fallback מוצג רק אם המודל נכשל ***
def say(situation, tracker, fallback):
    try:
        response = client.responses.create(
            model=MODEL, instructions=REPLY_PROMPT,
            input=json.dumps({"situation": situation, "do_not_repeat": RECENT_REPLIES[-6:]},
                             ensure_ascii=False))
        tracker.add_response(response)
        text = clean_text(response.output_text)
        if text and not any(c.isdigit() for c in text):
            RECENT_REPLIES.append(text)
            return text
    except Exception as e:
        print("say failed:", repr(e))
    return fallback


def classifier(state, tracker):
    tracker.step("קורא את הבקשה...")  # ***
    response = client.responses.parse(
        model=MODEL, instructions=CLASSIFIER_PROMPT,
        input=state["message"], text_format=ClassifierOutput)
    tracker.add_response(response)
    return response.output_parsed.model_dump()




# *** נוסף: פותר את החידה מהפתקים בלבד, בלי לראות את התשובה ***
def solve_riddle(draft, tracker):
    found = {"puzzleType": draft["puzzleType"], "notes": draft["notes"]}
    response = client.responses.create(
        model=MODEL, instructions=SOLVER_PROMPT,
        input=json.dumps(found, ensure_ascii=False))
    tracker.add_response(response)
    answers = re.findall(r"ANSWER:\W*(\d+|BROKEN)", response.output_text)
    # *** מוחזר גם ההסבר של הבודק, כדי שהכותב ידע מה לתקן ***
    return (answers[-1] if answers else "BROKEN"), response.output_text


# *** נוסף: מותר להריץ רק ביטוי לוגי פשוט על המתגים, ולא שום קוד אחר ***
ALLOWED_NODES = (ast.Expression, ast.BoolOp, ast.And, ast.Or, ast.UnaryOp, ast.Not, ast.Compare, ast.Eq,
                 ast.NotEq, ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.BinOp, ast.Add, ast.Mod, ast.Name, ast.Load,
                 ast.Constant, ast.List, ast.Call)
SWITCH_NAMES = ("s1", "s2", "s3", "s4", "s5")


def compile_rule(text):
    tree = ast.parse(text, mode="eval")
    for node in ast.walk(tree):
        if not isinstance(node, ALLOWED_NODES):
            raise ValueError("not allowed: " + text)
        if isinstance(node, ast.Name) and node.id not in SWITCH_NAMES + ("sum",):
            raise ValueError("unknown name: " + node.id)
        if isinstance(node, ast.Call) and getattr(node.func, "id", "") != "sum":
            raise ValueError("not allowed: " + text)
    return compile(tree, "rule", "eval")


# *** נוסף: בודק את כל 32 המצבים ומחזיר את אלה שמקיימים את כל הכללים ***
def matching_states(rules):
    codes = [compile_rule(rule.logic) for rule in rules]
    found = []
    for bits in itertools.product([False, True], repeat=5):
        values = dict(zip(SWITCH_NAMES, bits))
        if all(eval(code, {"__builtins__": {}, "sum": sum}, values) for code in codes):
            found.append("".join("1" if bit else "0" for bit in bits))
    return found


# *** נוסף: המודל ממציא את הכללים, והקוד מחשב את התשובה ***
def model_riddle(content, request, feedback, tracker):
    wanted = {"topic": content["name"], "request": request, "feedback": feedback}
    input_list = [{"role": "user", "content": json.dumps(wanted, ensure_ascii=False)}]
    for _ in range(3):  # ***
        response = client.responses.parse(
            model=MODEL, instructions=SWITCH_PROMPT, input=input_list, text_format=SwitchRiddle)
        tracker.add_response(response)
        if not response.output_parsed:
            continue
        rules = response.output_parsed.rules
        try:
            found = matching_states(rules)
        except Exception as e:
            found, problem = None, "A logic expression is invalid: %s" % e
        if found is not None and len(found) == 1:
            riddle = {"puzzleType": "switches", "notes": [rule.note for rule in rules]}
            solved, report = solve_riddle(riddle, tracker)
            print("SWITCH CHECK:", found[0], "solved:", solved)
            if solved == found[0]:
                return content | riddle | {"puzzles": found[0], "hints": [rule.hint for rule in rules],
                                           "objects": [rule.object for rule in rules]}
            problem = ("The Hebrew notes do not mean the same as the logic. Make every note precise. "
                       "Tester report:\n" + report[-1000:])
        elif found is not None:
            problem = ("%d states satisfy your logic: %s. Change the rules so exactly one remains. Use at most 5 rules."
                       % (len(found), found[:8]))
        print("SWITCH CHECK failed:", problem[:80])
        input_list += [{"role": "assistant", "content": response.output_text},
                       {"role": "user", "content": problem}]
    return None


# *** נוסף: הגרלת תשובה ו-4 או 5 כללים שרק היא מקיימת אותם ***
def pick_rules():
    states = list(itertools.product([0, 1], repeat=5))
    pool = []
    for a, b in itertools.permutations(range(5), 2):
        x, y = a + 1, b + 1
        pool += [
            ("if", lambda s, a=a, b=b: not s[a] or s[b], "if switch %d is up then switch %d is up" % (x, y)),
            ("same", lambda s, a=a, b=b: s[a] == s[b], "switches %d and %d are in the same position" % (x, y)),
            ("opposite", lambda s, a=a, b=b: s[a] != s[b], "switches %d and %d are in opposite positions" % (x, y)),
            ("not both", lambda s, a=a, b=b: not (s[a] and s[b]), "switches %d and %d are never both up" % (x, y)),
            ("one of", lambda s, a=a, b=b: s[a] or s[b], "at least one of switches %d and %d is up" % (x, y)),
        ]
    pool += [("count", lambda s, k=k: sum(s) == k, "exactly %d of the five switches are up" % k) for k in (2, 3)]

    while True:
        target = random.choice(states)
        true_rules = [rule for rule in pool if rule[1](target)]
        random.shuffle(true_rules)
        chosen, left = [], states
        for kind, check, text in true_rules:
            rest = [s for s in left if check(s)]
            # לא יותר משני כללים מאותו סוג, ורק כלל שבאמת פוסל מצבים
            if len(rest) < len(left) and [c[0] for c in chosen].count(kind) < 2:
                chosen.append((kind, check, text))
                left = rest
            if len(left) == 1:
                break
        # כל כלל נחוץ: בלעדיו יש יותר מתשובה אחת
        needed = all(sum(all(c[1](s) for c in chosen if c is not rule) for s in states) > 1 for rule in chosen)
        if len(left) == 1 and needed and 4 <= len(chosen) <= 5:
            return "".join(map(str, target)), [c[2] for c in chosen]


# *** נוסף: הכללים מהקוד, והמודל מספר אותם כסיפור של החדר ***
def code_riddle(content, tracker):
    for _ in range(3):
        target, rules = pick_rules()
        response = client.responses.parse(
            model=MODEL, instructions=STORY_PROMPT, text_format=Story,
            input=json.dumps({"topic": content["name"], "rules": rules}, ensure_ascii=False))
        tracker.add_response(response)
        if not response.output_parsed or len(response.output_parsed.notes) != len(rules):
            continue
        items = response.output_parsed.notes
        riddle = {"puzzleType": "switches", "notes": [item.note for item in items]}
        solved, _ = solve_riddle(riddle, tracker)
        print("STORY CHECK:", target, "solved:", solved)
        if solved == target:
            return content | riddle | {"puzzles": target, "hints": [item.hint for item in items],
                                       "objects": [item.object for item in items]}
    return None


# *** שילוב: קודם המודל לבד (3 ניסיונות), ורק אם נכשל - כללים מהקוד ***
def switch_riddle(content, request, feedback, tracker):
    return model_riddle(content, request, feedback, tracker) or code_riddle(content, tracker)


# *** שונה: בונה את החידה, בודק שהיא פתירה (עד 4 ניסיונות), ורק אז מצייר את החדר ***
def draft_room(state, tracker):
    previous = state.get("draft")
    attempt_state = dict(state)
    for attempt in range(4):  # ***
        tracker.step("מתקן את החידה..." if attempt else "כותב את תוכן החדר...")  # ***
        result = build_room(attempt_state, tracker)
        if "missing" in result:
            return result
        content = result["draft"]
        tracker.step("בודק שהחידה פתירה...")  # ***
        # חידה שלא השתנתה (תיקון עיצוב בלבד) כבר נבדקה
        if previous and content["notes"] == previous["notes"] and content["puzzles"] == previous["puzzles"]:
            solved, report = content["puzzles"], ""
        elif content["puzzleType"] == "switches":  # *** במתגים התשובה מחושבת בקוד ***
            content = switch_riddle(content, state["message"], state.get("feedback", ""), tracker)
            if not content:
                return {"failed": True}
            solved, report = content["puzzles"], ""
        else:
            solved, report = solve_riddle(content, tracker)  # ***
        print("RIDDLE CHECK:", content["puzzles"], "solved:", solved)
        if solved == content["puzzles"]:
            break
        attempt_state["draft"] = content
        attempt_state["feedback"] = (
            state.get("feedback", "") + "\nA tester solved your notes and did not reach puzzles. "
            "Keep the same topic and idea, fix exactly the problems the tester found and keep it simpler. "
            "Every quantity the player needs must be written in a note. Tester report:\n" + report[-1500:])
    else:
        return {"failed": True}

    tracker.step("מצייר את החדר...")  # ***
    drawing = draw_room(content, state.get("feedback", ""), tracker)
    if not drawing:
        return {"failed": True}
    content.pop("objects", None)
    return {"draft": content | drawing}


# *** נוסף: מצייר את כל החדר, ומוודא שיש חפץ לכל פתק וחפץ לחידה ***
def draw_room(content, feedback, tracker):
    wanted = {"topic": content["name"], "puzzleType": content["puzzleType"],
              "objects": content["objects"], "feedback": feedback}
    for _ in range(2):
        response = client.responses.create(
            model=MODEL, instructions=DRAW_PROMPT,
            input=json.dumps(wanted, ensure_ascii=False))
        tracker.add_response(response)
        text = response.output_text
        css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", text, re.S))
        text = re.sub(r"<style[^>]*>.*?</style>", "", text, flags=re.S)
        start, end = text.find("<div"), text.rfind("</div>")
        html = text[start:end + 6] if start >= 0 and end > start else ""
        indexes = set(re.findall(r'data-note="(\d+)"', html))
        expected = {str(i) for i in range(len(content["notes"]))}
        if indexes == expected and "data-puzzle" in html and 'class="scene"' in html:
            return {"html": html, "css": css}
        print("DRAW CHECK failed, note objects:", sorted(indexes))
    return None


def build_room(state, tracker):
    user_input = f"<message>{state['message']}</message>"
    if state.get("feedback"):
        old = {k: v for k, v in state["draft"].items() if k not in ("html", "css")}  # *** בלי הציור ***
        user_input += f"\n<draft>{old}</draft>"
        user_input += f"\n<feedback>{state['feedback']}</feedback>"

    input_list = [{"role": "user", "content": user_input}]
    tools = [GET_ROOMS_TOOL]  # ***

    for _ in range(5):
        response = client.responses.create(
            model=MODEL, instructions=BUILD_ROOM_PROMPT,
            input=input_list, tools=tools)  # ***
        tracker.add_response(response)
        input_list += response.output
        calls = [item for item in response.output if item.type == "function_call"]
        if not calls:
            if response.output_text.startswith("MISSING:"):
                return {"missing": clean_text(response.output_text.removeprefix("MISSING:"))}  # ***
            break
        for call in calls:
            tracker.add_tool_call()
            result = run_tool(call.name, json.loads(call.arguments))
            input_list.append({"type": "function_call_output",
                               "call_id": call.call_id, "output": result})
        # *** כלי שכבר שימש לא מוצע שוב ***
        used = {call.name for call in calls}
        tools = [t for t in tools if t["name"] not in used]
    else:
        raise RuntimeError("Too many tool rounds")

    # *** בקשה מפורשת לפני ההמרה ***
    input_list.append({"role": "user", "content": "Return the room above in the required structure."})

    for _ in range(3):
        final = client.responses.parse(
            model=MODEL,
            instructions="You are a software component inside a web application. "
                         "Format the room draft above into the required structure. "
                         "Keep the content as written.",
            input=input_list, text_format=RoomContent)
        tracker.add_response(final)
        if final.output_parsed:
            return {"draft": final.output_parsed.model_dump()}
    raise RuntimeError("The model did not return a room")

def summarize(state, tracker):
    tracker.step("מסכם את מה שמצאת...")  # ***
    found = {"notes": state["context"]["notes"], "hints": state["context"]["hints"]}
    if not found["notes"] and not found["hints"]:
        return {"summary": say("The player has not found any note or hint yet.", tracker,
                               "עוד לא מצאת פתקים או רמזים.")}  # ***
    response = client.responses.create(
        model=MODEL, instructions=SUMMARY_PROMPT,
        input=json.dumps(found, ensure_ascii=False))
    tracker.add_response(response)
    return {"summary": clean_text(response.output_text)}  # ***


def spotlight(state, tracker):
    tracker.step("מחפש איזה חפץ להאיר...")  # ***
    context = state["context"]
    # *** נוסף: בלי חפצים אין מה להאיר ***
    if not context["visible_ids"]:
        return {"reply": say("There is no object in this room that can be highlighted.", tracker,
                             "אין בחדר הזה חפץ שאפשר להאיר."), "actions": []}  # ***
    tools = [GET_ROOM_CLUES_TOOL, highlight_tool(context["visible_ids"])]
    input_list = [{"role": "user", "content": json.dumps(context, ensure_ascii=False)}]
    actions = []

    for _ in range(5):
        response = client.responses.create(
            model=MODEL, instructions=SPOTLIGHT_PROMPT,
            input=input_list, tools=tools)
        tracker.add_response(response)
        input_list += response.output
        calls = [item for item in response.output if item.type == "function_call"]
        if not calls:
            break
        for call in calls:
            tracker.add_tool_call()
            args = json.loads(call.arguments)
            if call.name in CLIENT_TOOLS:
                if args["target"] in context["visible_ids"]:
                    actions.append({"type": call.name, **args})
                result = json.dumps({"status": "done"})
            else:
                result = run_tool(call.name, args)
            input_list.append({"type": "function_call_output",
                               "call_id": call.call_id, "output": result})
        # *** כלי שכבר שימש לא מוצע שוב ***
        used = {call.name for call in calls}
        tools = [t for t in tools if t["name"] not in used]
    else:
        raise RuntimeError("Too many tool rounds")

    return {"reply": clean_text(response.output_text), "actions": actions}  # ***

