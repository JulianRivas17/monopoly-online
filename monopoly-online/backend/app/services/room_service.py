import random
import string
from uuid import uuid4
from typing import Optional, List, Dict
from datetime import datetime
from app.models.room import Room, RoomPlayer

# Memoria temporal de salas
ROOMS: Dict[str, Room] = {}

# Fichas disponibles
AVAILABLE_PIECES = ["dog", "car", "hat", "ship", "shoe", "wheelbarrow", "thimble", "boot"]

def _generate_room_code() -> str:
    """Genera un código único de 6 caracteres para la sala"""
    while True:
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        # Verificar que no existe
        if not any(room.code == code for room in ROOMS.values()):
            return code

def create_room(host_name: str, host_piece: str) -> Room:
    """Crea una nueva sala con el host como primer jugador"""
    room_id = str(uuid4())
    host_id = str(uuid4())
    
    host = RoomPlayer(
        id=host_id,
        name=host_name,
        piece=host_piece,
        is_host=True
    )
    
    room = Room(
        id=room_id,
        code=_generate_room_code(),
        host_id=host_id,
        players=[host],
        status="waiting",
        created_at=datetime.utcnow(),
        max_players=4
    )
    
    ROOMS[room_id] = room
    return room

def get_room(room_id: str) -> Optional[Room]:
    """Obtiene una sala por su ID"""
    return ROOMS.get(room_id)

def get_room_by_code(code: str) -> Optional[Room]:
    """Obtiene una sala por su código"""
    for room in ROOMS.values():
        if room.code == code:
            return room
    return None

def join_room(room_code: str, player_name: str, player_piece: str) -> Room:
    """Une un jugador a una sala"""
    room = get_room_by_code(room_code)
    if not room:
        raise ValueError("Sala no encontrada")
    
    if room.status != "waiting":
        raise ValueError("La sala ya ha iniciado o está cerrada")
    
    if len(room.players) >= room.max_players:
        raise ValueError("La sala está llena")
    
    # Verificar que la ficha no esté en uso
    if any(p.piece == player_piece for p in room.players):
        raise ValueError("Esta ficha ya está en uso")
    
    # Crear nuevo jugador
    new_player = RoomPlayer(
        id=str(uuid4()),
        name=player_name,
        piece=player_piece,
        is_host=False
    )
    
    room.players.append(new_player)
    return room

def leave_room(room_id: str, player_id: str) -> bool:
    """Elimina un jugador de una sala. Retorna True si la sala debe eliminarse"""
    room = ROOMS.get(room_id)
    if not room:
        return False
    
    # Si es el host y hay otros jugadores, transferir host
    if room.host_id == player_id and len(room.players) > 1:
        # Remover jugador
        room.players = [p for p in room.players if p.id != player_id]
        # Asignar nuevo host (el primero de la lista)
        if room.players:
            room.players[0].is_host = True
            room.host_id = room.players[0].id
        return False
    else:
        # Remover jugador
        room.players = [p for p in room.players if p.id != player_id]
        
        # Si no quedan jugadores o era el único, eliminar sala
        if len(room.players) == 0:
            del ROOMS[room_id]
            return True
    
    return False

def delete_room(room_id: str) -> bool:
    """Elimina una sala completamente"""
    if room_id in ROOMS:
        del ROOMS[room_id]
        return True
    return False

def list_rooms() -> List[Room]:
    """Lista todas las salas disponibles"""
    return [room for room in ROOMS.values() if room.status == "waiting"]

def get_available_pieces(room_id: str) -> List[str]:
    """Obtiene las fichas disponibles en una sala"""
    room = ROOMS.get(room_id)
    if not room:
        return AVAILABLE_PIECES.copy()
    
    used_pieces = {p.piece for p in room.players}
    return [piece for piece in AVAILABLE_PIECES if piece not in used_pieces]



