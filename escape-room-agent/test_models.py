from models import RoomDraft

room = RoomDraft(name="foo", notes=["bar"], hints=["baz"],
                 puzzles="1234", puzzleType="code", html="<div></div>", css=".foo { color: red; }")
# print(room)
import os
from dotenv import load_dotenv

load_dotenv()
print("OK" if os.getenv("API_KEY") else "MISSING")