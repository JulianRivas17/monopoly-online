import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { gameAPI } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { useGameContext } from '../context/GameContext';
import GameBoard from '../components/GameBoard';
import PlayerInfo from '../components/PlayerInfo';
import GameControls from '../components/GameControls';
import DiceModal from '../components/DiceModal';
import TileModal from '../components/TileModal';
import CardModal from '../components/CardModal';
import type { BoardTile, CardResult } from '../services/api';
import './Game.css';

export default function Game() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { gameState, setGameState, setCurrentPlayerId } = useGameContext();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);
  const [diceModal, setDiceModal] = useState<{
    isOpen: boolean;
    playerName: string;
    dice1: number | null;
    dice2: number | null;
    total: number | null;
  }>({
    isOpen: false,
    playerName: '',
    dice1: null,
    dice2: null,
    total: null,
  });
  const [tileModal, setTileModal] = useState<{
    isOpen: boolean;
    tile: BoardTile | null;
  }>({
    isOpen: false,
    tile: null,
  });
  const [cardModal, setCardModal] = useState<{
    isOpen: boolean;
    cardResult: CardResult | null;
    deckType: 'luck' | 'chest' | null;
  }>({
    isOpen: false,
    cardResult: null,
    deckType: null,
  });
  const [pendingCardDraw, setPendingCardDraw] = useState<{
    playerId: string;
    position: number;
  } | null>(null);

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
        
        // Identificar al jugador local usando el playerId guardado o por nombre/ficha
        // Primero intentar usar el playerId guardado en localStorage
        const savedPlayerId = localStorage.getItem('playerId');
        if (savedPlayerId && state.players.some(p => p.id === savedPlayerId)) {
          if (localPlayerId !== savedPlayerId) {
            setLocalPlayerId(savedPlayerId);
          }
        } else {
          // Si no hay playerId guardado, usar nombre y ficha del localStorage
          const playerName = localStorage.getItem('playerName');
          const playerPiece = localStorage.getItem('playerPiece');
          if (playerName && playerPiece) {
            const foundPlayer = state.players.find(
              p => p.name === playerName && p.piece === playerPiece
            );
            if (foundPlayer) {
              setLocalPlayerId(foundPlayer.id);
              localStorage.setItem('playerId', foundPlayer.id);
            }
          }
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
        // Si el juego fue finalizado, redirigir
        if (lastMessage.event === 'game_ended' || (lastMessage.game_state && lastMessage.game_state.event === 'game_ended')) {
          alert('La partida ha sido finalizada');
          navigate('/');
          return;
        }
        
        // Manejar evento de dados tirados
        if (lastMessage.event === 'dice_rolled') {
          const player = gameState?.players.find(p => p.id === lastMessage.player_id);
          const playerName = player?.name || 'Jugador';
          setDiceModal({
            isOpen: true,
            playerName,
            dice1: lastMessage.dice_1 || null,
            dice2: lastMessage.dice_2 || null,
            total: lastMessage.total || null,
          });
        }
        
        // Recargar estado del juego cuando hay actualizaciones
        try {
          const state = await gameAPI.getGameState(gameId);
          setGameState(state);
          setCurrentPlayerId(state.current_player_id);
          
          // Asegurar que localPlayerId se mantenga
          if (!localPlayerId) {
            const savedPlayerId = localStorage.getItem('playerId');
            if (savedPlayerId && state.players.some(p => p.id === savedPlayerId)) {
              setLocalPlayerId(savedPlayerId);
            } else {
              const playerName = localStorage.getItem('playerName');
              const playerPiece = localStorage.getItem('playerPiece');
              if (playerName && playerPiece) {
                const foundPlayer = state.players.find(
                  p => p.name === playerName && p.piece === playerPiece
                );
                if (foundPlayer) {
                  setLocalPlayerId(foundPlayer.id);
                  localStorage.setItem('playerId', foundPlayer.id);
                }
              }
            }
          }
        } catch (err) {
          // Si el juego no existe, redirigir
          if (err && typeof err === 'object' && 'response' in err) {
            const axiosError = err as any;
            if (axiosError.response?.status === 404) {
              alert('La partida ha sido finalizada');
              navigate('/');
            }
          }
          console.error('Error recargando estado:', err);
        }
      }
    };

    handleWebSocketMessage();
  }, [lastMessage, gameId, setGameState, setCurrentPlayerId, navigate, gameState, localPlayerId]);

  const handleAction = async () => {
    if (!gameId) return;
    try {
      const state = await gameAPI.getGameState(gameId);
      setGameState(state);
      setCurrentPlayerId(state.current_player_id);
      
      // Asegurar que localPlayerId se mantenga al recargar
      if (!localPlayerId) {
        const savedPlayerId = localStorage.getItem('playerId');
        if (savedPlayerId && state.players.some(p => p.id === savedPlayerId)) {
          setLocalPlayerId(savedPlayerId);
        }
      }

      // Verificar si el jugador actual cayó en una casilla de carta
      if (state.status === 'running' && state.current_player_id) {
        const currentPlayer = state.players.find(p => p.id === state.current_player_id);
        if (currentPlayer) {
          const currentTile = state.board.find(t => t.index === currentPlayer.position);
          if (currentTile && (currentTile.type === 'chance' || currentTile.type === 'community_chest')) {
            // Verificar que no hayamos procesado esta carta ya
            if (!pendingCardDraw || 
                pendingCardDraw.playerId !== currentPlayer.id || 
                pendingCardDraw.position !== currentPlayer.position) {
              setPendingCardDraw({
                playerId: currentPlayer.id,
                position: currentPlayer.position,
              });
              
              // Sacar la carta automáticamente
              try {
                const deck = currentTile.type === 'chance' ? 'luck' : 'chest';
                const cardResult = await gameAPI.drawCard(gameId, currentPlayer.id, deck);
                setCardModal({
                  isOpen: true,
                  cardResult,
                  deckType: deck,
                });
                // Recargar estado después de sacar la carta
                setTimeout(async () => {
                  const newState = await gameAPI.getGameState(gameId);
                  setGameState(newState);
                  setCurrentPlayerId(newState.current_player_id);
                }, 100);
              } catch (err: any) {
                console.error('Error al sacar carta:', err);
                setPendingCardDraw(null);
              }
            }
          } else {
            // Si no está en una casilla de carta, limpiar el estado pendiente
            setPendingCardDraw(null);
          }
        }
      }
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

  const handleEndGame = async () => {
    if (!gameId) return;
    if (!window.confirm('¿Estás seguro de que quieres finalizar la partida? Todos los jugadores serán redirigidos.')) {
      return;
    }
    try {
      await gameAPI.deleteGame(gameId);
      navigate('/');
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error al finalizar la partida');
    }
  };

  // Debug: Log para verificar identificación del jugador y fichas (debe estar antes de los returns)
  useEffect(() => {
    if (gameState) {
      const currentPlayer = localPlayerId
        ? gameState.players.find((p) => p.id === localPlayerId)
        : null;
      const isCurrentPlayer = currentPlayer?.id === gameState.current_player_id;
      
      console.log('Estado del juego:', {
        localPlayerId,
        currentPlayer: currentPlayer?.name,
        isCurrentPlayer,
        currentTurnPlayer: gameState.players.find(p => p.id === gameState.current_player_id)?.name,
        players: gameState.players.map(p => ({ 
          id: p.id, 
          name: p.name, 
          piece: p.piece, 
          position: p.position 
        }))
      });
    }
  }, [gameState, localPlayerId]);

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
          {gameState.status === 'running' && (
            <button onClick={handleEndGame} className="end-game-btn">
              Finalizar Partida
            </button>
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
              hasRolledDice={currentPlayer.has_rolled_dice || false}
              onAction={handleAction}
            />
          )}
        </div>

        <div className="game-main">
          <GameBoard
            board={gameState.board}
            players={gameState.players}
            currentPlayerId={gameState.current_player_id}
            onTileClick={(tile) => setTileModal({ isOpen: true, tile })}
          />
        </div>
      </div>

      <DiceModal
        isOpen={diceModal.isOpen}
        playerName={diceModal.playerName}
        dice1={diceModal.dice1}
        dice2={diceModal.dice2}
        total={diceModal.total}
        onClose={() => setDiceModal({ ...diceModal, isOpen: false })}
      />

      <TileModal
        isOpen={tileModal.isOpen}
        tile={tileModal.tile}
        onClose={() => setTileModal({ isOpen: false, tile: null })}
      />

      <CardModal
        isOpen={cardModal.isOpen}
        cardResult={cardModal.cardResult}
        deckType={cardModal.deckType}
        onClose={() => {
          setCardModal({ isOpen: false, cardResult: null, deckType: null });
          setPendingCardDraw(null);
          handleAction(); // Recargar estado después de cerrar la carta
        }}
      />
    </div>
  );
}

