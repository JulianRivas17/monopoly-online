import axios from 'axios';
import { API_ENDPOINTS } from '../config/api';

// ===== TIPOS DE SALAS (exportados primero) =====
export interface RoomPlayer {
  id: string;
  name: string;
  piece: string;
  is_host: boolean;
}

export interface RoomResponse {
  room_id: string;
  code: string;
  host_id: string;
  players: RoomPlayer[];
  status: string;
  max_players: number;
  game_id?: string | null;
}

export interface CreateRoomRequest {
  player_name: string;
  player_piece: string;
}

export interface JoinRoomRequest {
  room_code: string;
  player_name: string;
  player_piece: string;
}

// ===== TIPOS DE JUEGO =====
const api = axios.create({
  baseURL: API_ENDPOINTS.GAMES,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Tipos
export interface CreateGameRequest {
  players: string[];
}

export interface GameResponse {
  game_id: string;
  players: string[];
  message: string;
}

export interface GameState {
  game_id: string;
  status: string;
  current_player_id: string | null;
  players: PlayerState[];
  board: BoardTile[];
  log: string[];
  winner_id?: string | null;
}

export interface PlayerState {
  id: string;
  name: string;
  position: number;
  money: number;
  in_jail: boolean;
  jail_turns: number;
  get_out_of_jail_cards: number;
  piece?: string | null;  // Ficha del jugador
  has_rolled_dice?: boolean;  // Si el jugador ya tiró los dados en este turno
}

export interface BoardTile {
  index: number;
  name: string;
  type: string;
  price?: number;
  base_rent?: number;
  owner_id?: string;
  houses?: number;
  hotel?: boolean;
  color_group?: string;
}

export interface RollResult {
  game_id: string;
  player_id: string;
  dice_1: number;
  dice_2: number;
  total: number;
  old_position: number;
  new_position: number;
  passed_go: boolean;
  money: number;
}

export interface CardResult {
  game_id: string;
  player_id: string;
  card_text: string;
  old_position?: number;
  new_position?: number;
  money_change?: number;
  old_money?: number;
  new_money?: number;
  went_to_jail: boolean;
  got_out_of_jail_card: boolean;
}

// API Functions
export const gameAPI = {
  // Listar todos los juegos
  listGames: async () => {
    const response = await api.get('');
    return response.data;
  },

  // Crear un nuevo juego
  createGame: async (players: string[]) => {
    const response = await api.post('/start', { players });
    return response.data as GameResponse;
  },

  // Obtener un juego por ID
  getGame: async (gameId: string) => {
    const response = await api.get(`/${gameId}`);
    return response.data;
  },

  // Obtener estado del juego
  getGameState: async (gameId: string) => {
    const response = await api.get(`/${gameId}/state`);
    return response.data as GameState;
  },

  // Obtener tablero
  getBoard: async (gameId: string) => {
    const response = await api.get(`/${gameId}/board`);
    return response.data as BoardTile[];
  },

  // Obtener jugadores
  getPlayers: async (gameId: string) => {
    const response = await api.get(`/${gameId}/players`);
    return response.data;
  },

  // Iniciar juego
  startGame: async (gameId: string) => {
    const response = await api.post(`/${gameId}/start`);
    return response.data;
  },

  // Tirar dados
  rollDice: async (gameId: string, playerId: string) => {
    const response = await api.post(`/${gameId}/roll`, { player_id: playerId });
    return response.data as RollResult;
  },

  // Terminar turno
  endTurn: async (gameId: string, playerId: string) => {
    const response = await api.post(`/${gameId}/end-turn`, { player_id: playerId });
    return response.data;
  },

  // Comprar propiedad
  buyProperty: async (gameId: string, playerId: string, tileIndex: number) => {
    const response = await api.post(`/${gameId}/buy-property`, {
      player_id: playerId,
      tile_index: tileIndex,
    });
    return response.data;
  },

  // Construir casa
  buildHouse: async (gameId: string, playerId: string, tileIndex: number) => {
    const response = await api.post(`/${gameId}/build-house`, {
      player_id: playerId,
      tile_index: tileIndex,
    });
    return response.data;
  },

  // Construir hotel
  buildHotel: async (gameId: string, playerId: string, tileIndex: number) => {
    const response = await api.post(`/${gameId}/build-hotel`, {
      player_id: playerId,
      tile_index: tileIndex,
    });
    return response.data;
  },

  // Robar carta
  drawCard: async (gameId: string, playerId: string, deck: 'luck' | 'chest') => {
    const response = await api.post(`/${gameId}/draw-card`, {
      player_id: playerId,
      deck,
    });
    return response.data as CardResult;
  },

  // Pagar cárcel
  payJail: async (gameId: string, playerId: string) => {
    const response = await api.post(`/${gameId}/jail/pay`, { player_id: playerId });
    return response.data;
  },

  // Usar carta de salir de cárcel
  useGetOutOfJailCard: async (gameId: string, playerId: string) => {
    const response = await api.post(`/${gameId}/jail/use-card`, { player_id: playerId });
    return response.data;
  },

  // Declarar bancarrota
  declareBankrupt: async (gameId: string, playerId: string, toPlayerId?: string) => {
    const response = await api.post(`/${gameId}/bankrupt`, {
      player_id: playerId,
      to_player_id: toPlayerId || null,
    });
    return response.data;
  },

  // Eliminar juego
  deleteGame: async (gameId: string) => {
    const response = await api.delete(`/${gameId}`);
    return response.data;
  },
};

// API para Salas
const roomApi = axios.create({
  baseURL: API_ENDPOINTS.ROOMS,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 segundos de timeout
});

export const roomAPI = {
  // Obtener todas las fichas disponibles
  getPieces: async () => {
    const response = await roomApi.get('/pieces');
    return response.data.pieces as string[];
  },

  // Crear una sala
  createRoom: async (playerName: string, playerPiece: string) => {
    const response = await roomApi.post('/create', {
      player_name: playerName,
      player_piece: playerPiece,
    });
    return response.data as RoomResponse;
  },

  // Unirse a una sala
  joinRoom: async (roomCode: string, playerName: string, playerPiece: string) => {
    const response = await roomApi.post('/join', {
      room_code: roomCode,
      player_name: playerName,
      player_piece: playerPiece,
    });
    return response.data as RoomResponse;
  },

  // Obtener información de una sala
  getRoom: async (roomId: string) => {
    const response = await roomApi.get(`/${roomId}`);
    return response.data as RoomResponse;
  },

  // Obtener sala por código
  getRoomByCode: async (code: string) => {
    const response = await roomApi.get(`/code/${code}`);
    return response.data as RoomResponse;
  },

  // Obtener fichas disponibles en una sala
  getAvailablePieces: async (roomId: string) => {
    const response = await roomApi.get(`/${roomId}/pieces`);
    return response.data.available_pieces as string[];
  },

  // Abandonar sala
  leaveRoom: async (roomId: string, playerId: string) => {
    const response = await roomApi.post(`/${roomId}/leave`, { player_id: playerId });
    return response.data;
  },

  // Eliminar sala
  deleteRoom: async (roomId: string) => {
    const response = await roomApi.delete(`/${roomId}`);
    return response.data;
  },

  // Iniciar juego desde sala
  startGameFromRoom: async (roomId: string) => {
    const response = await roomApi.post(`/${roomId}/start-game`);
    return response.data;
  },

  // Listar todas las salas
  listRooms: async () => {
    const response = await roomApi.get('');
    return response.data as RoomResponse[];
  },
};

