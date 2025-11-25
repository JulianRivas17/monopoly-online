import axios from 'axios';
import { API_ENDPOINTS } from '../config/api';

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

