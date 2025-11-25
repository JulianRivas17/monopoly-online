from fastapi import APIRouter, HTTPException, Body
from typing import List
from app.schemas.room_schemas import (
    CreateRoomRequest,
    JoinRoomRequest,
    RoomResponse,
    AvailablePiecesResponse
)
from app.services.room_service import (
    create_room,
    get_room,
    get_room_by_code,
    join_room,
    leave_room,
    delete_room,
    list_rooms,
    get_available_pieces,
    AVAILABLE_PIECES
)
from app.services.game_service import create_game
from app.websockets.game_ws import broadcast_game_updated

router = APIRouter(prefix="/room", tags=["Room"])

@router.get("/pieces")
def get_all_pieces():
    """Obtiene todas las fichas disponibles"""
    return {"pieces": AVAILABLE_PIECES}

@router.post("/create", response_model=RoomResponse)
def create_room_endpoint(request: CreateRoomRequest):
    """Crea una nueva sala"""
    try:
        from app.services.room_service import ROOMS
        room = create_room(request.player_name, request.player_piece)
        print(f"Sala creada con ID: {room.id}, código: {room.code}")
        print(f"Total de salas: {len(ROOMS)}")
        return RoomResponse(
            room_id=room.id,
            code=room.code,
            host_id=room.host_id,
            players=[{"id": p.id, "name": p.name, "piece": p.piece, "is_host": p.is_host} for p in room.players],
            status=room.status,
            max_players=room.max_players,
            game_id=room.game_id
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/join", response_model=RoomResponse)
def join_room_endpoint(request: JoinRoomRequest):
    """Une un jugador a una sala existente"""
    try:
        room = join_room(request.room_code, request.player_name, request.player_piece)
        return RoomResponse(
            room_id=room.id,
            code=room.code,
            host_id=room.host_id,
            players=[{"id": p.id, "name": p.name, "piece": p.piece, "is_host": p.is_host} for p in room.players],
            status=room.status,
            max_players=room.max_players,
            game_id=room.game_id
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{room_id}", response_model=RoomResponse)
def get_room_endpoint(room_id: str):
    """Obtiene información de una sala"""
    from app.services.room_service import ROOMS
    print(f"Buscando sala con ID: {room_id}")
    print(f"Salas disponibles: {list(ROOMS.keys())}")
    room = get_room(room_id)
    if not room:
        raise HTTPException(status_code=404, detail=f"Sala no encontrada. ID buscado: {room_id}")
    
    return RoomResponse(
        room_id=room.id,
        code=room.code,
        host_id=room.host_id,
        players=[{"id": p.id, "name": p.name, "piece": p.piece, "is_host": p.is_host} for p in room.players],
        status=room.status,
        max_players=room.max_players,
        game_id=room.game_id
    )

@router.get("/code/{room_code}", response_model=RoomResponse)
def get_room_by_code_endpoint(room_code: str):
    """Obtiene información de una sala por su código"""
    room = get_room_by_code(room_code)
    if not room:
        raise HTTPException(status_code=404, detail="Sala no encontrada")
    
    return RoomResponse(
        room_id=room.id,
        code=room.code,
        host_id=room.host_id,
        players=[{"id": p.id, "name": p.name, "piece": p.piece, "is_host": p.is_host} for p in room.players],
        status=room.status,
        max_players=room.max_players,
        game_id=room.game_id
    )

@router.get("/{room_id}/pieces", response_model=AvailablePiecesResponse)
def get_available_pieces_endpoint(room_id: str):
    """Obtiene las fichas disponibles en una sala"""
    pieces = get_available_pieces(room_id)
    return AvailablePiecesResponse(available_pieces=pieces)

@router.post("/{room_id}/leave")
def leave_room_endpoint(room_id: str, player_id: str = Body(..., embed=True)):
    """Un jugador abandona la sala"""
    try:
        deleted = leave_room(room_id, player_id)
        return {"deleted": deleted, "message": "Jugador eliminado de la sala"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.delete("/{room_id}")
async def delete_room_endpoint(room_id: str):
    """Elimina una sala completamente (solo el host puede hacerlo)"""
    try:
        deleted = delete_room(room_id)
        if deleted:
            # Broadcast a todos los clientes conectados que la sala fue eliminada
            # Esto se manejará en el frontend
            return {"message": "Sala eliminada correctamente"}
        else:
            raise HTTPException(status_code=404, detail="Sala no encontrada")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("", response_model=List[RoomResponse])
def list_rooms_endpoint():
    """Lista todas las salas disponibles"""
    rooms = list_rooms()
    return [
        RoomResponse(
            room_id=room.id,
            code=room.code,
            host_id=room.host_id,
            players=[{"id": p.id, "name": p.name, "piece": p.piece, "is_host": p.is_host} for p in room.players],
            status=room.status,
            max_players=room.max_players,
            game_id=room.game_id
        )
        for room in rooms
    ]

@router.post("/{room_id}/start-game")
async def start_game_from_room(room_id: str):
    """Inicia el juego desde una sala. Solo el host puede hacerlo"""
    room = get_room(room_id)
    if not room:
        raise HTTPException(status_code=404, detail="Sala no encontrada")
    
    if room.status != "waiting":
        raise HTTPException(status_code=400, detail="La sala ya ha iniciado el juego")
    
    if len(room.players) < 2:
        raise HTTPException(status_code=400, detail="Se necesitan al menos 2 jugadores para iniciar")
    
    # Crear el juego con los jugadores de la sala
    player_names = [p.name for p in room.players]
    player_pieces = [p.piece for p in room.players]
    player_ids = [p.id for p in room.players]
    
    game = create_game(player_names, player_pieces, player_ids)
    
    # Actualizar la sala con el game_id
    room.game_id = game.id
    room.status = "started"
    
    return {
        "room_id": room.id,
        "game_id": game.id,
        "message": "Juego iniciado correctamente"
    }

