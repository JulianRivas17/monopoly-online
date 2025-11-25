from pydantic import BaseModel
from typing import List, Optional

class CreateGameRequest(BaseModel):
    players: List[str]

class GameResponse(BaseModel):
    game_id: str
    players: List[str]
    message: str

class MovePlayerRequest(BaseModel):
    game_id: str
    player_id: str
    steps: int

class MoveResult(BaseModel):
    game_id: str
    player_id: str
    old_position: int
    new_position: int
    passed_go: bool
    money: int

# Schemas para GameState
class PlayerState(BaseModel):
    id: str
    name: str
    position: int
    money: int
    in_jail: bool
    jail_turns: int = 0
    get_out_of_jail_cards: int = 0
    piece: Optional[str] = None  # Ficha del jugador
    has_rolled_dice: bool = False  # Si el jugador ya tiró los dados en este turno

class BoardTile(BaseModel):
    index: int  # Cambiado de position a index para coincidir con el frontend
    name: str
    type: str  # "go" | "property" | "tax" | "jail" | "go_to_jail" | "chance" | "community_chest"
    price: Optional[int] = None
    rent: Optional[int] = None

class GameState(BaseModel):
    game_id: str
    status: str  # "lobby" | "running" | "finished"
    current_player_id: Optional[str] = None
    players: List[PlayerState]
    board: List[BoardTile]
    log: Optional[List[str]] = []

# Schemas para turnos y dados
class RollDiceRequest(BaseModel):
    player_id: str

class RollResult(BaseModel):
    game_id: str
    player_id: str
    dice_1: int
    dice_2: int
    total: int
    old_position: int
    new_position: int
    passed_go: bool
    money: int

class EndTurnRequest(BaseModel):
    player_id: str

# Schemas para tablero y propiedades
class TileDTO(BaseModel):
    """DTO para casillas del tablero"""
    index: int
    name: str
    type: str
    # Campos opcionales para propiedades
    price: Optional[int] = None
    base_rent: Optional[int] = None
    owner_id: Optional[str] = None
    houses: Optional[int] = None
    hotel: Optional[bool] = None
    color_group: Optional[str] = None

class BuyPropertyRequest(BaseModel):
    player_id: str
    tile_index: int

class BuildHouseRequest(BaseModel):
    player_id: str
    tile_index: int

class BuildHotelRequest(BaseModel):
    player_id: str
    tile_index: int

# Schemas para cartas
class DrawCardRequest(BaseModel):
    player_id: str
    deck: str  # "luck" | "chest"

class CardResult(BaseModel):
    game_id: str
    player_id: str
    card_text: str
    old_position: Optional[int] = None
    new_position: Optional[int] = None
    money_change: Optional[int] = None
    old_money: Optional[int] = None
    new_money: Optional[int] = None
    went_to_jail: bool = False
    got_out_of_jail_card: bool = False

# Schemas para cárcel
class JailPayRequest(BaseModel):
    player_id: str

class JailUseCardRequest(BaseModel):
    player_id: str

# Schemas para bancarrota
class BankruptRequest(BaseModel):
    player_id: str
    to_player_id: Optional[str] = None

class WinnerInfo(BaseModel):
    winner_id: str
    winner_name: str
    reason: str

# Schemas para operaciones auxiliares
class GameSummary(BaseModel):
    game_id: str
    status: str
    players_count: int
    current_player_id: Optional[str] = None
    turn: int
    winner_id: Optional[str] = None