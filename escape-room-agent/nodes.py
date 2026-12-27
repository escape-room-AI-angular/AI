from openai_client import client, MODEL
from prompts import BUILD_ROOM_PROMPT, SUMMARY_PROMPT, SPOTLIGHT_PROMPT,CLASSIFIER_PROMPT
from user import GET_ROOM_CLUES_TOOL, highlight_tool
from tools import run_tool, CLIENT_TOOLS
from structured_output import RoomDraft
from admin import GET_ROOMS_TOOL
from tools import run_tool
import json
from structured_output import ClassifierOutput



def classifier(state, tracker):
    response = client.responses.parse(
        model=MODEL, instructions=CLASSIFIER_PROMPT,
        input=state["message"], text_format=ClassifierOutput)
    tracker.add_response(response)
    return response.output_parsed.model_dump()




def draft_room(state, tracker):
    user_input = f"<message>{state['message']}</message>"
    if state.get("feedback"):
        user_input += f"\n<draft>{state['draft']}</draft>"
        user_input += f"\n<feedback>{state['feedback']}</feedback>"

    input_list = [{"role": "user", "content": user_input}]

    for _ in range(5):
        response = client.responses.create(
            model=MODEL, instructions=BUILD_ROOM_PROMPT,
            input=input_list, tools=[GET_ROOMS_TOOL])
        tracker.add_response(response)
        input_list += response.output
        calls = [item for item in response.output if item.type == "function_call"]
        if not calls:
            if response.output_text.startswith("MISSING:"):
                return {"missing": response.output_text.removeprefix("MISSING:").strip()}
            break
        for call in calls:
            tracker.add_tool_call()
            result = run_tool(call.name, json.loads(call.arguments))
            input_list.append({"type": "function_call_output",
                               "call_id": call.call_id, "output": result})
    else:
        raise RuntimeError("Too many tool rounds")

    for attempt in range(3):
        final = client.responses.parse(
            model=MODEL,
            instructions="You are a software component inside a web application. "
                         "Format the room draft above into the required structure. "
                         "Keep the content as written.",
            input=input_list, text_format=RoomDraft)
        print("MODEL SAID:", response.output_text)
        tracker.add_response(final)
        if final.output_parsed:
            return {"draft": final.output_parsed.model_dump()}
    raise RuntimeError("The model did not return a room")

def summarize(state, tracker):
    found = {"notes": state["context"]["notes"], "hints": state["context"]["hints"]}
    if not found["notes"] and not found["hints"]:
        return {"summary": "עוד לא מצאת פתקים או רמזים."}
    response = client.responses.create(
        model=MODEL, instructions=SUMMARY_PROMPT,
        input=json.dumps(found, ensure_ascii=False))
    tracker.add_response(response)
    return {"summary": response.output_text}


def spotlight(state, tracker):
    context = state["context"]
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
    else:
        raise RuntimeError("Too many tool rounds")

    return {"reply": response.output_text, "actions": actions}

