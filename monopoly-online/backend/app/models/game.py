from pydantic import BaseModel
from typing import List, Optional, Dict
from .player import Player
from .tile import PropertyTile

class Game(BaseModel):
    id: str
    players: List[Player] = []
    current_turn: int = 0
    status: str = "lobby"  # "lobby" | "running" | "finished"
    current_player_id: Optional[str] = None
    properties: Dict[int, PropertyTile] = {}  # tile_index -> PropertyTile
    winner_id: Optional[str] = None
    winner_reason: Optional[str] = None
