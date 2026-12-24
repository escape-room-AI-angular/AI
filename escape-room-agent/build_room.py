import truststore
truststore.inject_into_ssl()

import os
from dotenv import load_dotenv
from openai import OpenAI
from models import RoomDraft

load_dotenv()
client = OpenAI(api_key=os.getenv("API_KEY"), base_url=os.getenv("BASE_URL"))

INSTRUCTIONS = """You build one room for an escape room game.
Write name, notes and hints in Hebrew.
If puzzleType is code, puzzles is 4 digits. If switches, puzzles is 5 characters of 0 and 1.
The notes must lead to the answer.
html: the room scene. Each clickable object that hides a note has data-note="0", "1" and so on.
css: every selector starts with .ai-room
No script, no event attributes, no human figures.
The room is 100% width and 500px height, with position: relative.
Objects are divs with position: absolute, spread over the room.
Draw objects with CSS only, without image files.
Write 3 to 5 notes and one hint for each note."""



def build_room(topic, difficulty, puzzle_type):  
    response = client.responses.parse(
    model=os.getenv("MODEL"),
    instructions=INSTRUCTIONS,
    input=f"topic: {topic}, difficulty: {difficulty}, puzzleType: {puzzle_type}",
    text_format=RoomDraft,
    )
    return response.output_parsed

if __name__ == "__main__":
    print(build_room("foo", "easy", "code"))