import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { roomAPI } from '../services/api';
import type { RoomResponse, RoomPlayer } from '../services/api';
import './Lobby.css';

export default function Lobby() {
  const { roomCode } = useParams<{ roomCode?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Determinar la acción basándose en la ruta
  const action = location.pathname.includes('/join/') ? 'join' : 
                 location.pathname.includes('/create') ? 'create' : null;
  const [room, setRoom] = useState<RoomResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localPlayerId, setLocalPlayerId] = useState<string | null>(null);

  useEffect(() => {
    const playerName = localStorage.getItem('playerName');
    const playerPiece = localStorage.getItem('playerPiece');

    if (!playerName || !playerPiece) {
      navigate('/');
      return;
    }

    const initializeRoom = async () => {
      setLoading(true);
      setError(null);

      try {
        console.log('Inicializando sala, acción:', action);
        if (action === 'create') {
          // Crear nueva sala
          console.log('Creando sala con:', { playerName, playerPiece });
          const newRoom = await roomAPI.createRoom(playerName, playerPiece);
          console.log('Sala creada:', newRoom);
          setRoom(newRoom);
          const foundPlayerId = newRoom.players.find(p => p.name === playerName && p.piece === playerPiece)?.id || null;
          setLocalPlayerId(foundPlayerId);
          // Guardar el playerId en localStorage para usarlo en el juego
          if (foundPlayerId) {
            localStorage.setItem('playerId', foundPlayerId);
          }
        } else if (action === 'join' && roomCode) {
          // Unirse a sala existente
          console.log('Uniéndose a sala:', roomCode);
          const joinedRoom = await roomAPI.joinRoom(roomCode.toUpperCase(), playerName, playerPiece);
          console.log('Unido a sala:', joinedRoom);
          setRoom(joinedRoom);
          const foundPlayerId = joinedRoom.players.find(p => p.name === playerName && p.piece === playerPiece)?.id || null;
          setLocalPlayerId(foundPlayerId);
          // Guardar el playerId en localStorage para usarlo en el juego
          if (foundPlayerId) {
            localStorage.setItem('playerId', foundPlayerId);
          }
        } else {
          console.error('Acción inválida:', { action, roomCode });
          setError('Acción inválida');
        }
      } catch (err: any) {
        console.error('Error al inicializar sala:', err);
        setError(err.response?.data?.detail || err.message || 'Error al procesar la solicitud');
      } finally {
        setLoading(false);
      }
    };

    if (action) {
      initializeRoom();
    } else {
      setError('Ruta inválida');
      setLoading(false);
    }
  }, [action, roomCode, navigate]);

  // Polling para actualizar la sala
  useEffect(() => {
    if (!room) return;

    const interval = setInterval(async () => {
      try {
        const updatedRoom = await roomAPI.getRoom(room.room_id);
        setRoom(updatedRoom);

        // Si el juego ha iniciado, redirigir
        if (updatedRoom.game_id) {
          navigate(`/game/${updatedRoom.game_id}`);
        }
      } catch (err) {
        console.error('Error actualizando sala:', err);
      }
    }, 2000); // Actualizar cada 2 segundos

    return () => clearInterval(interval);
  }, [room, navigate]);

  const handleStartGame = async () => {
    if (!room) return;

    const localPlayer = room.players.find(p => p.id === localPlayerId);
    if (!localPlayer || !localPlayer.is_host) {
      alert('Solo el host puede iniciar el juego');
      return;
    }

    if (room.players.length < 2) {
      alert('Se necesitan al menos 2 jugadores para iniciar');
      return;
    }

    setLoading(true);
    try {
      const result = await roomAPI.startGameFromRoom(room.room_id);
      // Guardar el playerId del jugador local para usarlo en el juego
      if (localPlayerId) {
        localStorage.setItem('playerId', localPlayerId);
      }
      navigate(`/game/${result.game_id}`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error al iniciar el juego');
      setLoading(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!room || !localPlayerId) return;

    try {
      await roomAPI.leaveRoom(room.room_id, localPlayerId);
      navigate('/');
    } catch (err) {
      console.error('Error al abandonar sala:', err);
    }
  };

  if (loading && !room) {
    return (
      <div className="lobby">
        <div className="lobby-container">
          <div className="loading-spinner"></div>
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  if (error && !room) {
    return (
      <div className="lobby">
        <div className="lobby-container">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/')}>Volver al Inicio</button>
        </div>
      </div>
    );
  }

  if (!room) {
    return null;
  }

  const localPlayer = room.players.find(p => p.id === localPlayerId);
  const isHost = localPlayer?.is_host || false;

  return (
    <div className="lobby">
      <div className="lobby-container">
        <h1>Monopoly Online</h1>
        <div className="room-info">
          <h2>Sala: {room.code}</h2>
          <p className="room-status">
            {room.players.length} / {room.max_players} jugadores
          </p>
        </div>

        <div className="players-list">
          <h3>Jugadores en la Sala</h3>
          {room.players.map((player: RoomPlayer) => (
            <div
              key={player.id}
              className={`player-item ${player.id === localPlayerId ? 'you' : ''} ${player.is_host ? 'host' : ''}`}
            >
              <div className="player-info">
                <span className="player-piece">{getPieceEmoji(player.piece)}</span>
                <span className="player-name">{player.name}</span>
                {player.is_host && <span className="host-badge">Host</span>}
                {player.id === localPlayerId && <span className="you-badge">Tú</span>}
              </div>
            </div>
          ))}
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="lobby-actions">
          {isHost && (
            <button
              onClick={handleStartGame}
              disabled={loading || room.players.length < 2}
              className="start-game-btn"
            >
              {loading ? 'Iniciando...' : 'Iniciar Juego'}
            </button>
          )}
          {!isHost && (
            <p className="waiting-message">Esperando a que el host inicie el juego...</p>
          )}
          <button onClick={handleLeaveRoom} className="leave-btn">
            Abandonar Sala
          </button>
        </div>
      </div>
    </div>
  );
}

function getPieceEmoji(piece: string): string {
  const emojis: { [key: string]: string } = {
    dog: '🐕',
    car: '🚗',
    hat: '🎩',
    ship: '🚢',
    shoe: '👞',
    wheelbarrow: '🛒',
    thimble: '🧵',
    boot: '🥾',
  };
  return emojis[piece] || '👤';
}
