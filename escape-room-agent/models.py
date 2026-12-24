from typing import Literal
from pydantic import BaseModel

class RoomDraft(BaseModel):
    name: str
    notes: list[str]
    hints: list[str]
    puzzles: str
    puzzleType: Literal["code", "switches"]
    html: str
    css: str

    