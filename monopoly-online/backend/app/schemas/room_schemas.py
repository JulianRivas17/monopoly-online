from pydantic import BaseModel
from typing import List, Optional

class CreateRoomRequest(BaseModel):
    player_name: str
    player_piece: str

class JoinRoomRequest(BaseModel):
    room_code: str
    player_name: str
    player_piece: str

class RoomResponse(BaseModel):
    room_id: str
    code: str
    host_id: str
    players: List[dict]
    status: str
    max_players: int
    game_id: Optional[str] = None

class RoomPlayerResponse(BaseModel):
    id: str
    name: str
    piece: str
    is_host: bool

class AvailablePiecesResponse(BaseModel):
    available_pieces: List[str]



