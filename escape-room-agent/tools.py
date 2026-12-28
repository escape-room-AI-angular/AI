import json
from admin import get_rooms
from user import get_room_clues
from openai_client import client, MODEL


TOOL_FUNCTIONS = {"get_rooms": get_rooms, "get_room_clues": get_room_clues}
CLIENT_TOOLS = {"highlight_element"}


def run_tool(name, args):
    try:
        result = TOOL_FUNCTIONS[name](**args)
    except Exception as e:
        result = {"error": str(e)}
    return json.dumps(result, ensure_ascii=False)


# def react_loop(tracker, instructions, input_list, tools):
#     actions = []
#     for _ in range(5):
#         response = client.responses.create(
#             model=MODEL, instructions=instructions, input=input_list, tools=tools)
#         tracker.add_response(response)
#         input_list += response.output
#         calls = [item for item in response.output if item.type == "function_call"]
#         if not calls:
#             return response.output_text, actions
#         for call in calls:
#             tracker.add_tool_call()
#             args = json.loads(call.arguments)
#             if call.name in CLIENT_TOOLS:
#                 actions.append({"type": call.name, **args})
#                 result = json.dumps({"status": "done"})
#             else:
#                 result = run_tool(call.name, args)
#             input_list.append({"type": "function_call_output",
#                                "call_id": call.call_id, "output": result})
#     return "Reached step limit.", actions





