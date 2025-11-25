import { useEffect, useState } from 'react';
import type { CardResult } from '../services/api';
import './CardModal.css';

interface CardModalProps {
  isOpen: boolean;
  cardResult: CardResult | null;
  deckType: 'luck' | 'chest' | null;
  onClose: () => void;
}

export default function CardModal({ isOpen, cardResult, deckType, onClose }: CardModalProps) {
  const [isAnimating, setIsAnimating] = useState(true);

  useEffect(() => {
    if (isOpen && cardResult) {
      setIsAnimating(true);
      // Animación de entrada
      setTimeout(() => {
        setIsAnimating(false);
      }, 500);
    }
  }, [isOpen, cardResult]);

  if (!isOpen || !cardResult || !deckType) return null;

  const getDeckInfo = () => {
    if (deckType === 'luck') {
      return {
        title: 'Suerte',
        icon: '❓',
        color: '#ff6b6b',
        gradient: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
      };
    } else {
      return {
        title: 'Caja de Comunidad',
        icon: '📦',
        color: '#4ecdc4',
        gradient: 'linear-gradient(135deg, #4ecdc4 0%, #44a08d 100%)',
      };
    }
  };

  const deckInfo = getDeckInfo();

  const getEffectIcon = (): string => {
    if (cardResult.money_change) {
      return cardResult.money_change > 0 ? '💰' : '💸';
    }
    if (cardResult.new_position !== undefined && cardResult.old_position !== cardResult.new_position) {
      return '🚶';
    }
    if (cardResult.went_to_jail) {
      return '🔒';
    }
    if (cardResult.got_out_of_jail_card) {
      return '🔓';
    }
    return '🎴';
  };

  return (
    <div className="card-modal-overlay" onClick={onClose}>
      <div 
        className={`card-modal-content ${isAnimating ? 'animating' : ''}`}
        onClick={(e) => e.stopPropagation()}
        style={{ '--card-gradient': deckInfo.gradient } as React.CSSProperties}
      >
        {/* Encabezado de la carta */}
        <div className="card-header" style={{ background: deckInfo.gradient }}>
          <div className="card-deck-icon">{deckInfo.icon}</div>
          <h2>{deckInfo.title}</h2>
        </div>

        {/* Cuerpo de la carta */}
        <div className="card-body">
          <div className="card-text-container">
            <div className="card-icon-large">{getEffectIcon()}</div>
            <p className="card-text">{cardResult.card_text}</p>
          </div>

          {/* Efectos de la carta */}
          <div className="card-effects">
            {cardResult.money_change !== undefined && cardResult.money_change !== 0 && (
              <div className={`effect-item ${cardResult.money_change > 0 ? 'positive' : 'negative'}`}>
                <span className="effect-icon">{cardResult.money_change > 0 ? '💰' : '💸'}</span>
                <span className="effect-label">Dinero:</span>
                <span className="effect-value">
                  {cardResult.money_change > 0 ? '+' : ''}${Math.abs(cardResult.money_change)}
                </span>
              </div>
            )}

            {cardResult.new_position !== undefined && 
             cardResult.old_position !== undefined && 
             cardResult.old_position !== cardResult.new_position && (
              <div className="effect-item">
                <span className="effect-icon">🚶</span>
                <span className="effect-label">Movimiento:</span>
                <span className="effect-value">
                  Casilla {cardResult.old_position} → {cardResult.new_position}
                </span>
              </div>
            )}

            {cardResult.went_to_jail && (
              <div className="effect-item negative">
                <span className="effect-icon">🔒</span>
                <span className="effect-label">Efecto:</span>
                <span className="effect-value">Ve a la Cárcel</span>
              </div>
            )}

            {cardResult.got_out_of_jail_card && (
              <div className="effect-item positive">
                <span className="effect-icon">🔓</span>
                <span className="effect-label">Efecto:</span>
                <span className="effect-value">Carta de Salir de Cárcel</span>
              </div>
            )}

            {cardResult.new_money !== undefined && cardResult.old_money !== undefined && (
              <div className="effect-item">
                <span className="effect-icon">💵</span>
                <span className="effect-label">Dinero total:</span>
                <span className="effect-value">
                  ${cardResult.old_money} → ${cardResult.new_money}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Pie de la carta */}
        <div className="card-footer">
          <button className="card-close-btn" onClick={onClose}>
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
}



