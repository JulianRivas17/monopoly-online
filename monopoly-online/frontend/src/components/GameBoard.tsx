import type { BoardTile, PlayerState } from '../services/api';
import './GameBoard.css';

interface GameBoardProps {
  board: BoardTile[];
  players: PlayerState[];
  currentPlayerId: string | null;
}

export default function GameBoard({ board, players, currentPlayerId }: GameBoardProps) {
  const getPlayerAtPosition = (position: number) => {
    return players.filter((p) => p.position === position);
  };

  const getTileColor = (tile: BoardTile) => {
    if (tile.type === 'property' && tile.color_group) {
      const colors: { [key: string]: string } = {
        marrón: '#8B4513',
        celeste: '#87CEEB',
        rosa: '#FFB6C1',
        naranja: '#FFA500',
        rojo: '#FF4444',
        amarillo: '#FFD700',
        verde: '#32CD32',
        azul: '#4169E1',
        ferrocarril: '#808080',
        servicio: '#00CED1',
      };
      return colors[tile.color_group] || '#E0E0E0';
    }
    return '#E0E0E0';
  };

  return (
    <div className="game-board">
      {board.map((tile) => {
        const playersAtTile = getPlayerAtPosition(tile.index);
        const isProperty = tile.type === 'property';
        const isOwned = isProperty && tile.owner_id;

        return (
          <div
            key={tile.index}
            className={`board-tile ${tile.type} ${currentPlayerId && players.find(p => p.id === currentPlayerId)?.position === tile.index ? 'current-player' : ''}`}
            style={{
              backgroundColor: isProperty ? getTileColor(tile) : undefined,
            }}
            title={tile.name}
          >
            <div className="tile-name">{tile.name}</div>
            {isProperty && tile.price && (
              <div className="tile-price">${tile.price}</div>
            )}
            {isOwned && (
              <div className="tile-owner">●</div>
            )}
            {tile.houses !== undefined && tile.houses > 0 && (
              <div className="tile-houses">{tile.houses}🏠</div>
            )}
            {tile.hotel && <div className="tile-hotel">🏨</div>}
            {playersAtTile.length > 0 && (
              <div className="tile-players">
                {playersAtTile.map((p, i) => (
                  <span key={p.id} className="player-marker" style={{ left: `${i * 8}px` }}>
                    👤
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

