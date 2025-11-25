import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { gameAPI } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { useGameContext } from '../context/GameContext';
import GameBoard from '../components/GameBoard';
import PlayerInfo from '../components/PlayerInfo';
import GameControls from '../components/GameControls';
import './Game.css';

export default function Game() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { gameState, setGameState, setCurrentPlayerId } = useGameContext();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);

  const { lastMessage, isConnected } = useWebSocket(gameId || null);

  // Cargar estado inicial del juego
  useEffect(() => {
    if (!gameId) {
      navigate('/');
      return;
    }

    const loadGameState = async () => {
      try {
        const state = await gameAPI.getGameState(gameId);
        setGameState(state);
        setCurrentPlayerId(state.current_player_id);
        
        // Guardar el primer jugador como "tú" (en producción esto vendría de autenticación)
        if (state.players.length > 0 && !localPlayerId) {
          setLocalPlayerId(state.players[0].id);
        }
        
        setLoading(false);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Error al cargar el juego');
        setLoading(false);
      }
    };

    loadGameState();
  }, [gameId, navigate, setGameState, setCurrentPlayerId, localPlayerId]);

  // Manejar mensajes WebSocket
  useEffect(() => {
    if (!lastMessage || !gameId) return;

    const handleWebSocketMessage = async () => {
      if (lastMessage.type === 'game_event') {
        // Recargar estado del juego cuando hay actualizaciones
        try {
          const state = await gameAPI.getGameState(gameId);
          setGameState(state);
          setCurrentPlayerId(state.current_player_id);
        } catch (err) {
          console.error('Error recargando estado:', err);
        }
      }
    };

    handleWebSocketMessage();
  }, [lastMessage, gameId, setGameState, setCurrentPlayerId]);

  const handleAction = async () => {
    if (!gameId) return;
    try {
      const state = await gameAPI.getGameState(gameId);
      setGameState(state);
      setCurrentPlayerId(state.current_player_id);
    } catch (err) {
      console.error('Error recargando estado:', err);
    }
  };

  const handleStartGame = async () => {
    if (!gameId) return;
    try {
      await gameAPI.startGame(gameId);
      handleAction();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error al iniciar el juego');
    }
  };

  if (loading) {
    return (
      <div className="game-loading">
        <div className="loading-spinner"></div>
        <p>Cargando juego...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="game-error">
        <h2>Error</h2>
        <p>{error}</p>
        <button onClick={() => navigate('/')}>Volver al Lobby</button>
      </div>
    );
  }

  if (!gameState) {
    return null;
  }

  const currentPlayer = localPlayerId
    ? gameState.players.find((p) => p.id === localPlayerId)
    : null;
  const isCurrentPlayer = currentPlayer?.id === gameState.current_player_id;

  return (
    <div className="game">
      <div className="game-header">
        <h1>Monopoly Online</h1>
        <div className="game-status">
          <span className={`status-badge ${gameState.status}`}>
            {gameState.status === 'lobby' && 'Lobby'}
            {gameState.status === 'running' && 'En Juego'}
            {gameState.status === 'finished' && 'Terminado'}
          </span>
          {isConnected ? (
            <span className="ws-status connected">● Conectado</span>
          ) : (
            <span className="ws-status disconnected">○ Desconectado</span>
          )}
        </div>
      </div>

      {gameState.status === 'lobby' && (
        <div className="lobby-prompt">
          <p>Esperando a que el juego inicie...</p>
          <button onClick={handleStartGame} className="start-game-btn">
            Iniciar Juego
          </button>
        </div>
      )}

      {gameState.status === 'finished' && gameState.winner_id && (
        <div className="game-finished">
          <h2>¡Juego Terminado!</h2>
          <p>
            Ganador: {gameState.players.find((p) => p.id === gameState.winner_id)?.name}
          </p>
        </div>
      )}

      <div className="game-content">
        <div className="game-sidebar">
          <h2>Jugadores</h2>
          {gameState.players.map((player) => (
            <PlayerInfo
              key={player.id}
              player={player}
              isCurrentPlayer={player.id === gameState.current_player_id}
              isYou={player.id === localPlayerId}
            />
          ))}

          {currentPlayer && gameState.status === 'running' && (
            <GameControls
              gameId={gameId!}
              playerId={currentPlayer.id}
              isCurrentPlayer={isCurrentPlayer}
              playerPosition={currentPlayer.position}
              inJail={currentPlayer.in_jail}
              hasGetOutOfJailCard={currentPlayer.get_out_of_jail_cards > 0}
              onAction={handleAction}
            />
          )}
        </div>

        <div className="game-main">
          <GameBoard
            board={gameState.board}
            players={gameState.players}
            currentPlayerId={gameState.current_player_id}
          />
        </div>
      </div>
    </div>
  );
}

