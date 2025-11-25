import type { BoardTile } from '../services/api';
import './TileModal.css';

interface TileModalProps {
  isOpen: boolean;
  tile: BoardTile | null;
  onClose: () => void;
}

export default function TileModal({ isOpen, tile, onClose }: TileModalProps) {
  if (!isOpen || !tile) return null;

  const getTileDescription = (tile: BoardTile): string => {
    switch (tile.type) {
      case 'go':
        return 'Cada vez que pases por aquí o aterrices en esta casilla, recibes $200 del banco.';
      case 'jail':
        return 'Estás de visita en la cárcel. No puedes comprar propiedades ni realizar acciones mientras estés aquí.';
      case 'go_to_jail':
        return '¡Ve directo a la cárcel! No pases por Salida, no cobres $200.';
      case 'chance':
        return 'Toma una carta de Suerte. Las cartas pueden hacerte avanzar, retroceder, ganar o perder dinero, o incluso ir a la cárcel.';
      case 'community_chest':
        return 'Toma una carta de Caja de Comunidad. Estas cartas pueden darte dinero, hacerte pagar, o moverte a otra casilla.';
      case 'tax':
        return tile.name.includes('Renta')
          ? 'Paga $200 de impuesto sobre la renta al banco.'
          : 'Paga $100 de impuesto de lujo al banco.';
      case 'property':
        if (tile.color_group === 'ferrocarril') {
          return `Ferrocarril: Si posees más ferrocarriles, el alquiler aumenta. Alquiler base: $${tile.base_rent || 25}.`;
        }
        if (tile.color_group === 'servicio') {
          return `Servicio Público: El alquiler depende de los dados tirados. Precio: $${tile.price}.`;
        }
        return `Propiedad: Puedes comprarla si está disponible. Precio: $${tile.price}. Alquiler base: $${tile.base_rent || 0}.`;
      default:
        return 'Casilla especial del tablero.';
    }
  };

  const getChanceExamples = (): string[] => {
    return [
      'Avanza hasta Salida',
      'Avanza hasta la Avenida Illinois',
      'Recibe $50 del banco',
      'Recibe $100 del banco',
      'Paga $15 de impuestos',
      'Ve a la Cárcel',
      'Sal de la Cárcel gratis',
    ];
  };

  const getCommunityChestExamples = (): string[] => {
    return [
      'Recibe $200 del banco',
      'Recibe $100 del banco',
      'Paga $50 de impuestos',
      'Avanza hasta Salida',
      'Avanza hasta la Cárcel',
      'Sal de la Cárcel gratis',
    ];
  };

  const getTileIcon = (): string => {
    switch (tile.type) {
      case 'go':
        return '🏁';
      case 'jail':
        return '🔒';
      case 'go_to_jail':
        return '🚨';
      case 'chance':
        return '❓';
      case 'community_chest':
        return '📦';
      case 'tax':
        return '💰';
      case 'property':
        if (tile.color_group === 'ferrocarril') return '🚂';
        if (tile.color_group === 'servicio') return '⚡';
        return '🏠';
      default:
        return '📍';
    }
  };

  return (
    <div className="tile-modal-overlay" onClick={onClose}>
      <div className="tile-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="tile-modal-header">
          <span className="tile-icon">{getTileIcon()}</span>
          <h2>{tile.name}</h2>
          <button className="tile-modal-close-btn" onClick={onClose}>×</button>
        </div>

        <div className="tile-modal-body">
          <div className="tile-description">
            <p>{getTileDescription(tile)}</p>
          </div>

          {tile.type === 'property' && (
            <div className="tile-property-info">
              {tile.price && (
                <div className="info-row">
                  <span className="info-label">Precio:</span>
                  <span className="info-value">${tile.price}</span>
                </div>
              )}
              {tile.base_rent !== undefined && (
                <div className="info-row">
                  <span className="info-label">Alquiler base:</span>
                  <span className="info-value">${tile.base_rent}</span>
                </div>
              )}
              {tile.color_group && (
                <div className="info-row">
                  <span className="info-label">Grupo de color:</span>
                  <span className="info-value">{tile.color_group}</span>
                </div>
              )}
              {tile.owner_id && (
                <div className="info-row">
                  <span className="info-label">Propietario:</span>
                  <span className="info-value">Propiedad comprada</span>
                </div>
              )}
              {tile.houses !== undefined && tile.houses > 0 && (
                <div className="info-row">
                  <span className="info-label">Casas:</span>
                  <span className="info-value">{tile.houses}</span>
                </div>
              )}
              {tile.hotel && (
                <div className="info-row">
                  <span className="info-label">Hotel:</span>
                  <span className="info-value">Sí</span>
                </div>
              )}
            </div>
          )}

          {tile.type === 'chance' && (
            <div className="tile-cards-examples">
              <h3>Ejemplos de cartas de Suerte:</h3>
              <ul>
                {getChanceExamples().map((example, index) => (
                  <li key={index}>{example}</li>
                ))}
              </ul>
            </div>
          )}

          {tile.type === 'community_chest' && (
            <div className="tile-cards-examples">
              <h3>Ejemplos de cartas de Caja de Comunidad:</h3>
              <ul>
                {getCommunityChestExamples().map((example, index) => (
                  <li key={index}>{example}</li>
                ))}
              </ul>
            </div>
          )}

          {tile.type === 'tax' && (
            <div className="tile-tax-info">
              <div className="info-row">
                <span className="info-label">Monto a pagar:</span>
                <span className="info-value">
                  {tile.name.includes('Renta') ? '$200' : '$100'}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="tile-modal-footer">
          <button className="tile-modal-ok-btn" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}



