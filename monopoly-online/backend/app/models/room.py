from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class RoomPlayer(BaseModel):
    """Jugador en una sala (antes de iniciar el juego)"""
    id: str
    name: str
    piece: str  # Ficha del jugador (ej: "dog", "car", "hat", etc.)
    is_host: bool = False  # Si es el creador de la sala

class Room(BaseModel):
    """Sala de espera antes de iniciar el juego"""
    id: str
    code: str  # Código único de 6 caracteres para unirse
    host_id: str  # ID del jugador que creó la sala
    players: List[RoomPlayer] = []
    status: str = "waiting"  # "waiting" | "starting" | "started"
    created_at: datetime
    max_players: int = 4  # Máximo de jugadores
    game_id: Optional[str] = None  # ID del juego cuando se inicia



