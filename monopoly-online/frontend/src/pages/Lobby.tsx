import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gameAPI } from '../services/api';
import './Lobby.css';

export default function Lobby() {
  const [playerNames, setPlayerNames] = useState<string[]>(['', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const addPlayer = () => {
    setPlayerNames([...playerNames, '']);
  };

  const removePlayer = (index: number) => {
    if (playerNames.length > 2) {
      setPlayerNames(playerNames.filter((_, i) => i !== index));
    }
  };

  const updatePlayerName = (index: number, name: string) => {
    const updated = [...playerNames];
    updated[index] = name;
    setPlayerNames(updated);
  };

  const handleCreateGame = async () => {
    const names = playerNames.filter((name) => name.trim() !== '');
    if (names.length < 2) {
      setError('Se necesitan al menos 2 jugadores');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await gameAPI.createGame(names);
      navigate(`/game/${response.game_id}`);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error al crear el juego');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lobby">
      <div className="lobby-container">
        <h1>Monopoly Online</h1>
        <h2>Crear Nueva Partida</h2>

        <div className="players-setup">
          <h3>Jugadores</h3>
          {playerNames.map((name, index) => (
            <div key={index} className="player-input-row">
              <input
                type="text"
                placeholder={`Jugador ${index + 1}`}
                value={name}
                onChange={(e) => updatePlayerName(index, e.target.value)}
                className="player-input"
              />
              {playerNames.length > 2 && (
                <button
                  onClick={() => removePlayer(index)}
                  className="remove-player-btn"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button onClick={addPlayer} className="add-player-btn">
            + Agregar Jugador
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <button
          onClick={handleCreateGame}
          disabled={loading}
          className="create-game-btn"
        >
          {loading ? 'Creando...' : 'Crear Partida'}
        </button>
      </div>
    </div>
  );
}


