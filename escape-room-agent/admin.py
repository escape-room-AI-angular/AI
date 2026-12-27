import httpx

def get_rooms():
    response = httpx.get("http://localhost:3000/api/rooms")
    return [room["name"] for room in response.json()]


def save_room(room, jwt):
    response = httpx.post("http://localhost:3000/api/rooms", json=room,
                          headers={"Authorization": jwt})
    response.raise_for_status()
    return response.json()





GET_ROOMS_TOOL = {
    "type": "function",
    "name": "get_rooms",
    "description": "Returns the names of the existing rooms.",
    "parameters": {"type": "object", "properties": {}, "required": [], "additionalProperties": False},
}

