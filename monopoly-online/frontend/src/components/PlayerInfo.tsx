import type { PlayerState } from '../services/api';
import './PlayerInfo.css';

interface PlayerInfoProps {
  player: PlayerState;
  isCurrentPlayer: boolean;
  isYou: boolean;
}

export default function PlayerInfo({ player, isCurrentPlayer, isYou }: PlayerInfoProps) {
  const getPieceEmoji = (piece: string | null | undefined): string => {
    if (!piece) return '👤';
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
  };

  return (
    <div className={`player-info ${isCurrentPlayer ? 'current' : ''} ${isYou ? 'you' : ''}`}>
      <div className="player-header">
        <div className="player-name-row">
          <span className="player-piece">{getPieceEmoji(player.piece)}</span>
          <h3>{player.name} {isYou && '(Tú)'}</h3>
        </div>
        {isCurrentPlayer && <span className="turn-badge">Tu Turno</span>}
      </div>
      <div className="player-stats">
        <div className="stat">
          <span className="stat-label">Dinero:</span>
          <span className="stat-value">${player.money}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Posición:</span>
          <span className="stat-value">{player.position}</span>
        </div>
        {player.in_jail && (
          <div className="stat jail">
            <span className="stat-label">Cárcel:</span>
            <span className="stat-value">{player.jail_turns}/3 turnos</span>
          </div>
        )}
        {player.get_out_of_jail_cards > 0 && (
          <div className="stat">
            <span className="stat-label">Cartas salir:</span>
            <span className="stat-value">{player.get_out_of_jail_cards}</span>
          </div>
        )}
      </div>
    </div>
  );
}

