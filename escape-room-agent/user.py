

import httpx


def get_room_clues(room_number):
    response = httpx.get("http://localhost:3000/api/rooms")
    response.raise_for_status()
    for room in response.json():
        if room["order"] == room_number:
            return {"notes": room["notes"], "hints": room["hints"]}
    return {"error": "Room not found"}  


GET_ROOM_CLUES_TOOL = {
    "type": "function",
    "name": "get_room_clues",
    "description": "Returns the notes and hints of a room, without the answer.",
    "parameters": {
        "type": "object",
        "properties": {"room_number": {"type": "integer"}},
        "required": ["room_number"],
        "additionalProperties": False,
    },
    "strict": True,
}


def highlight_tool(allowed_ids):
    return {
        "type": "function",
        "name": "highlight_element",
        "description": "Highlights one object on the screen.",
        "parameters": {
            "type": "object",
            "properties": {"target": {"type": "string", "enum": allowed_ids}},
            "required": ["target"],
            "additionalProperties": False,
        },
        "strict": True,
    }



