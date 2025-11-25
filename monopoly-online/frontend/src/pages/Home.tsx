import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [selectedPiece, setSelectedPiece] = useState<string>('');
  const [roomCode, setRoomCode] = useState('');

  const pieces = [
    { id: 'dog', name: 'Perro', emoji: '🐕' },
    { id: 'car', name: 'Coche', emoji: '🚗' },
    { id: 'hat', name: 'Sombrero', emoji: '🎩' },
    { id: 'ship', name: 'Barco', emoji: '🚢' },
    { id: 'shoe', name: 'Zapato', emoji: '👞' },
    { id: 'wheelbarrow', name: 'Carretilla', emoji: '🛒' },
    { id: 'thimble', name: 'Dedal', emoji: '🧵' },
    { id: 'boot', name: 'Bota', emoji: '🥾' },
  ];

  const handleCreateRoom = () => {
    if (!playerName.trim() || !selectedPiece) {
      alert('Por favor, ingresa tu nombre y selecciona una ficha');
      return;
    }
    // Guardar datos del jugador en localStorage
    localStorage.setItem('playerName', playerName);
    localStorage.setItem('playerPiece', selectedPiece);
    navigate('/lobby/create');
  };

  const handleJoinRoom = () => {
    if (!playerName.trim() || !selectedPiece || !roomCode.trim()) {
      alert('Por favor, completa todos los campos');
      return;
    }
    // Guardar datos del jugador en localStorage
    localStorage.setItem('playerName', playerName);
    localStorage.setItem('playerPiece', selectedPiece);
    navigate(`/lobby/join/${roomCode.toUpperCase()}`);
  };

  return (
    <div className="home">
      <div className="home-container">
        <h1>Monopoly Online</h1>
        <p className="subtitle">Elige una opción para comenzar</p>

        {!showCreateRoom && !showJoinRoom && (
          <div className="home-options">
            <button
              className="option-btn create-btn"
              onClick={() => {
                setShowCreateRoom(true);
                setShowJoinRoom(false);
              }}
            >
              Crear Sala
            </button>
            <button
              className="option-btn join-btn"
              onClick={() => {
                setShowJoinRoom(true);
                setShowCreateRoom(false);
              }}
            >
              Unirse a Sala
            </button>
          </div>
        )}

        {showCreateRoom && (
          <div className="player-setup">
            <h2>Crear Nueva Sala</h2>
            <div className="form-group">
              <label>Tu Nombre:</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Ingresa tu nombre"
                maxLength={20}
              />
            </div>
            <div className="form-group">
              <label>Selecciona tu Ficha:</label>
              <div className="pieces-grid">
                {pieces.map((piece) => (
                  <button
                    key={piece.id}
                    className={`piece-btn ${selectedPiece === piece.id ? 'selected' : ''}`}
                    onClick={() => setSelectedPiece(piece.id)}
                  >
                    <span className="piece-emoji">{piece.emoji}</span>
                    <span className="piece-name">{piece.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="form-actions">
              <button className="btn-primary" onClick={handleCreateRoom}>
                Crear Sala
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  setShowCreateRoom(false);
                  setPlayerName('');
                  setSelectedPiece('');
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {showJoinRoom && (
          <div className="player-setup">
            <h2>Unirse a Sala</h2>
            <div className="form-group">
              <label>Tu Nombre:</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Ingresa tu nombre"
                maxLength={20}
              />
            </div>
            <div className="form-group">
              <label>Código de Sala:</label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="Ingresa el código (6 caracteres)"
                maxLength={6}
                style={{ textTransform: 'uppercase' }}
              />
            </div>
            <div className="form-group">
              <label>Selecciona tu Ficha:</label>
              <div className="pieces-grid">
                {pieces.map((piece) => (
                  <button
                    key={piece.id}
                    className={`piece-btn ${selectedPiece === piece.id ? 'selected' : ''}`}
                    onClick={() => setSelectedPiece(piece.id)}
                  >
                    <span className="piece-emoji">{piece.emoji}</span>
                    <span className="piece-name">{piece.name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="form-actions">
              <button className="btn-primary" onClick={handleJoinRoom}>
                Unirse
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  setShowJoinRoom(false);
                  setPlayerName('');
                  setSelectedPiece('');
                  setRoomCode('');
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



