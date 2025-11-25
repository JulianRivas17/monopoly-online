from typing import List
from fastapi import APIRouter, HTTPException
from app.websockets.game_ws import (
    broadcast_game_updated,
    broadcast_dice_rolled,
    broadcast_player_moved,
    broadcast_property_bought,
    broadcast_turn_ended
)
from app.schemas.game_schemas import (
    CreateGameRequest, 
    GameResponse, 
    MovePlayerRequest, 
    GameState,
    RollDiceRequest,
    RollResult,
    EndTurnRequest,
    TileDTO,
    BuyPropertyRequest,
    BuildHouseRequest,
    BuildHotelRequest,
    DrawCardRequest,
    CardResult,
    JailPayRequest,
    JailUseCardRequest,
    BankruptRequest,
    GameSummary
)
from app.services.game_service import create_game, get_game, GameService

router = APIRouter(prefix="/game", tags=["Game"])

@router.get("/test")
def test_endpoint():
    return {"message": "Game endpoint funcionando!"}

@router.get("", response_model=List[GameSummary])
def list_games():
    """Lista todos los juegos en memoria (útil para desarrollo/debug)"""
    return GameService.list_games()

@router.post("/start", response_model=GameResponse)
def start_game(data: CreateGameRequest):
    game = create_game(data.players)

    return GameResponse(
        game_id=game.id,
        players=[p.name for p in game.players],
        message="Juego creado exitosamente"
    )

@router.get("/{game_id}")
def get_game_by_id(game_id: str):
    game = get_game(game_id)
    if not game:
        raise HTTPException(status_code=404, detail="Juego no encontrado")

    return game

@router.post("/move")
def move_player(request: MovePlayerRequest):
    return GameService.move_player(request)

@router.get("/{game_id}/players")
def list_players(game_id: str):
    game = get_game(game_id)
    if not game:
        raise HTTPException(status_code=404, detail="Juego no encontrado")
    return {"game_id": game_id, "players": [{"id": p.id, "name": p.name, "position": p.position, "money": p.money} for p in game.players]}

@router.get("/{game_id}/state", response_model=GameState)
def get_game_state(game_id: str):
    """Obtiene el estado completo del juego"""
    game_state = GameService.get_game_state(game_id)
    if not game_state:
        raise HTTPException(status_code=404, detail="Juego no encontrado")
    return game_state

@router.post("/{game_id}/roll", response_model=RollResult)
async def roll_dice(game_id: str, request: RollDiceRequest):
    """Tira los dados, calcula los pasos y mueve al jugador"""
    try:
        result = GameService.roll_dice(game_id, request.player_id)
        # Broadcast evento de dados tirados
        await broadcast_dice_rolled(game_id, request.player_id, result.dice_1, result.dice_2, result.total)
        # Broadcast evento de movimiento
        await broadcast_player_moved(game_id, request.player_id, result.old_position, result.new_position)
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/end-turn")
async def end_turn(game_id: str, request: EndTurnRequest):
    """Termina el turno del jugador actual y avanza al siguiente"""
    try:
        result = GameService.end_turn(game_id, request.player_id)
        # Broadcast evento de turno terminado
        await broadcast_turn_ended(game_id, result["previous_player_id"], result["current_player_id"])
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/start")
async def start_game_endpoint(game_id: str):
    """Inicia el juego cambiando el status a 'running'"""
    try:
        result = GameService.start_game(game_id)
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.get("/{game_id}/board", response_model=List[TileDTO])
def get_board(game_id: str):
    """Obtiene el tablero completo con el estado de las propiedades"""
    try:
        return GameService.get_board(game_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/buy-property")
async def buy_property(game_id: str, request: BuyPropertyRequest):
    """Compra una propiedad"""
    try:
        result = GameService.buy_property(game_id, request.player_id, request.tile_index)
        # Broadcast evento de propiedad comprada
        await broadcast_property_bought(game_id, request.player_id, request.tile_index, result["property_name"])
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/build-house")
async def build_house(game_id: str, request: BuildHouseRequest):
    """Construye una casa en una propiedad"""
    try:
        result = GameService.build_house(game_id, request.player_id, request.tile_index)
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/build-hotel")
async def build_hotel(game_id: str, request: BuildHotelRequest):
    """Construye un hotel en una propiedad"""
    try:
        result = GameService.build_hotel(game_id, request.player_id, request.tile_index)
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/draw-card", response_model=CardResult)
async def draw_card(game_id: str, request: DrawCardRequest):
    """Roba una carta del mazo especificado y aplica su efecto"""
    try:
        result = GameService.draw_card(game_id, request.player_id, request.deck)
        # Si hubo movimiento, broadcast
        if result.new_position is not None:
            await broadcast_player_moved(game_id, request.player_id, result.old_position or 0, result.new_position)
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/jail/pay")
async def pay_jail(game_id: str, request: JailPayRequest):
    """Paga para salir de la cárcel"""
    try:
        result = GameService.pay_jail(game_id, request.player_id)
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/jail/use-card")
async def use_get_out_of_jail_card(game_id: str, request: JailUseCardRequest):
    """Usa una carta de salir de cárcel"""
    try:
        result = GameService.use_get_out_of_jail_card(game_id, request.player_id)
        # Broadcast actualización del juego
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.post("/{game_id}/bankrupt")
async def declare_bankrupt(game_id: str, request: BankruptRequest):
    """Declara bancarrota de un jugador y transfiere sus bienes"""
    try:
        result = GameService.declare_bankrupt(game_id, request.player_id, request.to_player_id)
        # Broadcast actualización del juego (puede incluir fin del juego)
        await broadcast_game_updated(game_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")

@router.delete("/{game_id}")
async def delete_game(game_id: str):
    """Elimina un juego de la memoria y notifica a todos los clientes"""
    try:
        result = GameService.delete_game(game_id)
        # Broadcast que el juego fue eliminado
        await broadcast_game_updated(game_id, {"event": "game_ended", "message": "La partida ha sido finalizada"})
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error interno: {str(e)}")
