from fastapi import WebSocket, WebSocketDisconnect, HTTPException
from typing import Dict, Set
import json
import logging
from datetime import datetime

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Gestiona las conexiones WebSocket por juego"""
    
    def __init__(self):
        # Diccionario: {game_id: set(websocket)}
        self.active_connections: Dict[str, Set[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, game_id: str):
        """Conecta un cliente WebSocket a un juego"""
        await websocket.accept()
        
        if game_id not in self.active_connections:
            self.active_connections[game_id] = set()
        
        self.active_connections[game_id].add(websocket)
        logger.info(f"Cliente conectado al juego {game_id}. Total: {len(self.active_connections[game_id])}")
    
    def disconnect(self, websocket: WebSocket, game_id: str):
        """Desconecta un cliente WebSocket de un juego"""
        if game_id in self.active_connections:
            self.active_connections[game_id].discard(websocket)
            
            # Si no hay más conexiones, eliminar la entrada
            if len(self.active_connections[game_id]) == 0:
                del self.active_connections[game_id]
                logger.info(f"Último cliente desconectado del juego {game_id}")
            else:
                logger.info(f"Cliente desconectado del juego {game_id}. Restantes: {len(self.active_connections[game_id])}")
    
    async def send_personal_message(self, message: dict, websocket: WebSocket):
        """Envía un mensaje a un cliente específico"""
        try:
            await websocket.send_json(message)
        except Exception as e:
            logger.error(f"Error enviando mensaje personal: {e}")
    
    async def broadcast_to_game(self, game_id: str, message: dict):
        """Envía un mensaje a todos los clientes conectados a un juego"""
        if game_id not in self.active_connections:
            return
        
        # Crear una copia del set para evitar problemas durante la iteración
        connections = self.active_connections[game_id].copy()
        
        disconnected = []
        for connection in connections:
            try:
                await connection.send_json(message)
            except Exception as e:
                logger.warning(f"Error enviando mensaje a cliente: {e}")
                disconnected.append(connection)
        
        # Limpiar conexiones desconectadas
        for connection in disconnected:
            self.disconnect(connection, game_id)
    
    def get_connection_count(self, game_id: str) -> int:
        """Retorna el número de conexiones activas para un juego"""
        return len(self.active_connections.get(game_id, set()))


# Instancia global del manager
manager = ConnectionManager()


async def websocket_endpoint(websocket: WebSocket, game_id: str):
    """Endpoint WebSocket para un juego específico"""
    await manager.connect(websocket, game_id)
    
    try:
        # Enviar evento de conexión exitosa
        await manager.send_personal_message({
            "type": "connection",
            "event": "connected",
            "game_id": game_id,
            "message": "Conectado al juego exitosamente"
        }, websocket)
        
        # Mantener la conexión abierta y escuchar mensajes
        while True:
            try:
                # Recibir mensaje del cliente
                data = await websocket.receive_text()
                
                try:
                    message = json.loads(data)
                    event_type = message.get("type", "unknown")
                    
                    # Procesar diferentes tipos de mensajes
                    if event_type == "ping":
                        # Responder a ping con pong
                        await manager.send_personal_message({
                            "type": "pong",
                            "event": "pong",
                            "timestamp": message.get("timestamp")
                        }, websocket)
                    elif event_type == "player_joined":
                        # Broadcast que un jugador se unió
                        await manager.broadcast_to_game(game_id, {
                            "type": "game_event",
                            "event": "player_joined",
                            "game_id": game_id,
                            "player_id": message.get("player_id"),
                            "data": message.get("data", {})
                        })
                    else:
                        # Reenviar otros mensajes como broadcast
                        await manager.broadcast_to_game(game_id, {
                            "type": "game_event",
                            "event": event_type,
                            "game_id": game_id,
                            "data": message
                        })
                        
                except json.JSONDecodeError:
                    await manager.send_personal_message({
                        "type": "error",
                        "event": "invalid_message",
                        "message": "Mensaje JSON inválido"
                    }, websocket)
                    
            except WebSocketDisconnect:
                break
            except Exception as e:
                logger.error(f"Error procesando mensaje WebSocket: {e}")
                await manager.send_personal_message({
                    "type": "error",
                    "event": "processing_error",
                    "message": str(e)
                }, websocket)
                
    except WebSocketDisconnect:
        logger.info(f"Cliente desconectado del juego {game_id}")
    except Exception as e:
        logger.error(f"Error en WebSocket endpoint: {e}")
    finally:
        manager.disconnect(websocket, game_id)


# Funciones helper para broadcasting de eventos desde GameService
async def broadcast_player_joined(game_id: str, player_id: str, player_name: str):
    """Broadcast evento de jugador unido"""
    await manager.broadcast_to_game(game_id, {
        "type": "game_event",
        "event": "player_joined",
        "game_id": game_id,
        "player_id": player_id,
        "player_name": player_name,
        "timestamp": datetime.utcnow().isoformat()
    })


async def broadcast_player_moved(game_id: str, player_id: str, old_position: int, new_position: int):
    """Broadcast evento de jugador movido"""
    await manager.broadcast_to_game(game_id, {
        "type": "game_event",
        "event": "player_moved",
        "game_id": game_id,
        "player_id": player_id,
        "old_position": old_position,
        "new_position": new_position,
        "timestamp": datetime.utcnow().isoformat()
    })


async def broadcast_game_updated(game_id: str, game_state: dict = None):
    """Broadcast evento de actualización del juego"""
    await manager.broadcast_to_game(game_id, {
        "type": "game_event",
        "event": "game_updated",
        "game_id": game_id,
        "game_state": game_state,
        "timestamp": datetime.utcnow().isoformat()
    })


async def broadcast_dice_rolled(game_id: str, player_id: str, dice_1: int, dice_2: int, total: int):
    """Broadcast evento de dados tirados"""
    await manager.broadcast_to_game(game_id, {
        "type": "game_event",
        "event": "dice_rolled",
        "game_id": game_id,
        "player_id": player_id,
        "dice_1": dice_1,
        "dice_2": dice_2,
        "total": total,
        "timestamp": datetime.utcnow().isoformat()
    })


async def broadcast_property_bought(game_id: str, player_id: str, tile_index: int, property_name: str):
    """Broadcast evento de propiedad comprada"""
    await manager.broadcast_to_game(game_id, {
        "type": "game_event",
        "event": "property_bought",
        "game_id": game_id,
        "player_id": player_id,
        "tile_index": tile_index,
        "property_name": property_name,
        "timestamp": datetime.utcnow().isoformat()
    })


async def broadcast_turn_ended(game_id: str, previous_player_id: str, current_player_id: str):
    """Broadcast evento de turno terminado"""
    await manager.broadcast_to_game(game_id, {
        "type": "game_event",
        "event": "turn_ended",
        "game_id": game_id,
        "previous_player_id": previous_player_id,
        "current_player_id": current_player_id,
        "timestamp": datetime.utcnow().isoformat()
    })

