import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { GameState } from '../services/api';

interface GameContextType {
  gameState: GameState | null;
  setGameState: (state: GameState | null) => void;
  currentPlayerId: string | null;
  setCurrentPlayerId: (id: string | null) => void;
  gameId: string | null;
  setGameId: (id: string | null) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider = ({ children }: { children: ReactNode }) => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [gameId, setGameId] = useState<string | null>(null);

  return (
    <GameContext.Provider
      value={{
        gameState,
        setGameState,
        currentPlayerId,
        setCurrentPlayerId,
        gameId,
        setGameId,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGameContext = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGameContext debe usarse dentro de GameProvider');
  }
  return context;
};

