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


# *** נוסף: תוכן החדר בלי הציור. הציור נעשה בשלב נפרד ***
class RoomContent(BaseModel):
    name: str = Field(description="the name of the room")
    notes: list[str] = Field(description="the notes from the room")
    hints: list[str] = Field(description="the hints from the room")
    puzzles: str = Field(description="the answer of the puzzle")
    puzzleType: Literal["code", "switches"] = Field(description="the puzzleType from the room")
    objects: list[str] = Field(description="one Hebrew object name for every note, in order")


# *** נוסף: כלל בחידת מתגים, בעברית לשחקן ובצורה לוגית לקוד ***
class SwitchRule(BaseModel):
    note: str = Field(description="Hebrew note for the player")
    logic: str = Field(description="the same rule as a boolean expression over s1..s5")
    hint: str = Field(description="Hebrew hint")
    object: str = Field(description="Hebrew object name that holds the note")


class SwitchRiddle(BaseModel):
    rules: list[SwitchRule]


# *** נוסף: סיפור לכלל שהקוד הגריל ***
class StoryNote(BaseModel):
    note: str = Field(description="Hebrew note for the player")
    hint: str = Field(description="Hebrew hint")
    object: str = Field(description="Hebrew object name that holds the note")


class Story(BaseModel):
    notes: list[StoryNote]


class Action(BaseModel):
    type: Literal["highlight"]
    target: str


class SpotlightResult(BaseModel):
    text: str
    actions: list[Action]


class ClassifierOutput(BaseModel):
    confidence: float = Field(ge=0.0, le=1.0)
    category:Literal["build_room", "spotlight", "other"]


