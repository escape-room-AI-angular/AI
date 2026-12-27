from typing import Literal
from pydantic import BaseModel,Field

class RoomDraft(BaseModel):
    name: str =Field(description=" the name of the room")
    notes: list[str] = Field(description="the notes from the room")
    hints: list[str] = Field(description="the hints from the room")
    puzzles: str = Field(description="the answer of the puzzle")
    puzzleType: Literal["code", "switches"] = Field(description="the puzzleType from the room")
    html: str = Field(description="HTML of the room scene only, without script or event attributes. Objects are div elements. Each clickable object that hides a note has class hit and data-note with the note index, starting from 0.")
    css: str = Field(description="the style from the room")


class Action(BaseModel):
    type: Literal["highlight"]
    target: str


class SpotlightResult(BaseModel):
    text: str
    actions: list[Action]


class ClassifierOutput(BaseModel):
    confidence: float = Field(ge=0.0, le=1.0)
    category:Literal["build_room", "spotlight", "other"]


