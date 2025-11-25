export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';

export const API_ENDPOINTS = {
  GAMES: `${API_BASE_URL}/api/v1/game`,
  GAME: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}`,
  GAME_STATE: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/state`,
  GAME_BOARD: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/board`,
  GAME_PLAYERS: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/players`,
  GAME_START: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/start`,
  GAME_ROLL: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/roll`,
  GAME_END_TURN: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/end-turn`,
  GAME_BUY_PROPERTY: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/buy-property`,
  GAME_BUILD_HOUSE: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/build-house`,
  GAME_BUILD_HOTEL: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/build-hotel`,
  GAME_DRAW_CARD: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/draw-card`,
  GAME_JAIL_PAY: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/jail/pay`,
  GAME_JAIL_USE_CARD: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/jail/use-card`,
  GAME_BANKRUPT: (gameId: string) => `${API_BASE_URL}/api/v1/game/${gameId}/bankrupt`,
  ROOMS: `${API_BASE_URL}/api/v1/room`,
  ROOM: (roomId: string) => `${API_BASE_URL}/api/v1/room/${roomId}`,
  ROOM_BY_CODE: (code: string) => `${API_BASE_URL}/api/v1/room/code/${code}`,
  WS_GAME: (gameId: string) => `${WS_BASE_URL}/ws/game/${gameId}`,
};


