import { useEffect } from 'react';
import type { BoardTile, PlayerState } from '../services/api';
import './GameBoard.css';

interface GameBoardProps {
  board: BoardTile[];
  players: PlayerState[];
  currentPlayerId: string | null;
  onTileClick?: (tile: BoardTile) => void;
}

export default function GameBoard({ board, players, currentPlayerId, onTileClick }: GameBoardProps) {
  const getPlayerAtPosition = (position: number) => {
    return players.filter((p) => p.position === position);
  };
  
  // Debug: Verificar que los jugadores tengan fichas y posiciones
  useEffect(() => {
    console.log('Jugadores en el tablero:', players.map(p => ({
      name: p.name,
      piece: p.piece,
      position: p.position
    })));
    console.log('Tiles del tablero (primeros 5):', board.slice(0, 5).map(t => ({
      index: t.index,
      name: t.name
    })));
    console.log('Verificando jugadores en posiciones:', {
      pos3: players.filter(p => p.position === 3),
      pos12: players.filter(p => p.position === 12)
    });
  }, [players, board]);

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

  const getTileColor = (tile: BoardTile) => {
    if (tile.type === 'property' && tile.color_group) {
      const colors: { [key: string]: string } = {
        marrón: '#8B4513',
        celeste: '#87CEEB',
        rosa: '#FF69B4',
        naranja: '#FF8C00',
        rojo: '#DC143C',
        amarillo: '#FFD700',
        verde: '#228B22',
        azul: '#0000CD',
        ferrocarril: '#2F4F4F',
        servicio: '#00CED1',
      };
      return colors[tile.color_group] || '#F5F5DC';
    }
    return '#F5F5DC';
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
              backgroundColor: isProperty ? '#ffffff' : undefined,
              '--property-color': isProperty && tile.color_group ? getTileColor(tile) : undefined,
            } as React.CSSProperties & { '--property-color'?: string }}
            title={tile.name}
            onClick={() => onTileClick && onTileClick(tile)}
          >
            <div className="tile-name">{tile.name}</div>
            {tile.type === 'chance' && (
              <div className="tile-card-icon chance-card">
                <div className="card-symbol">?</div>
              </div>
            )}
            {tile.type === 'community_chest' && (
              <div className="tile-card-icon chest-card">
                <div className="card-symbol">📦</div>
              </div>
            )}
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
                {playersAtTile.map((p) => (
                  <span key={p.id} className="player-marker">
                    {getPieceEmoji(p.piece)}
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

