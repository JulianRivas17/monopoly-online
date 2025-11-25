import { useState } from 'react';
import { gameAPI } from '../services/api';
import './GameControls.css';

interface GameControlsProps {
  gameId: string;
  playerId: string;
  isCurrentPlayer: boolean;
  playerPosition: number;
  inJail: boolean;
  hasGetOutOfJailCard: boolean;
  hasRolledDice: boolean;
  onAction: () => void;
}

export default function GameControls({
  gameId,
  playerId,
  isCurrentPlayer,
  playerPosition,
  inJail,
  hasGetOutOfJailCard,
  hasRolledDice,
  onAction,
}: GameControlsProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [diceResult, setDiceResult] = useState<{ dice1: number; dice2: number } | null>(null);

  const handleRollDice = async () => {
    if (!isCurrentPlayer) return;
    setLoading('roll');
    try {
      const result = await gameAPI.rollDice(gameId, playerId);
      setDiceResult({ dice1: result.dice_1, dice2: result.dice_2 });
      setTimeout(() => setDiceResult(null), 3000);
      onAction();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Error al tirar dados');
    } finally {
      setLoading(null);
    }
  };

  const handleEndTurn = async () => {
    if (!isCurrentPlayer) return;
    setLoading('endTurn');
    try {
      await gameAPI.endTurn(gameId, playerId);
      onAction();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Error al terminar turno');
    } finally {
      setLoading(null);
    }
  };

  const handleBuyProperty = async () => {
    if (!isCurrentPlayer) return;
    setLoading('buy');
    try {
      await gameAPI.buyProperty(gameId, playerId, playerPosition);
      onAction();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Error al comprar propiedad');
    } finally {
      setLoading(null);
    }
  };

  const handlePayJail = async () => {
    if (!isCurrentPlayer || !inJail) return;
    setLoading('payJail');
    try {
      await gameAPI.payJail(gameId, playerId);
      onAction();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Error al pagar cárcel');
    } finally {
      setLoading(null);
    }
  };

  const handleUseJailCard = async () => {
    if (!isCurrentPlayer || !inJail || !hasGetOutOfJailCard) return;
    setLoading('useCard');
    try {
      await gameAPI.useGetOutOfJailCard(gameId, playerId);
      onAction();
    } catch (error: any) {
      alert(error.response?.data?.detail || 'Error al usar carta');
    } finally {
      setLoading(null);
    }
  };

  if (!isCurrentPlayer) {
    return (
      <div className="game-controls">
        <div className="waiting-message">Esperando tu turno...</div>
      </div>
    );
  }

  return (
    <div className="game-controls">
      {diceResult && (
        <div className="dice-result">
          🎲 {diceResult.dice1} + {diceResult.dice2} = {diceResult.dice1 + diceResult.dice2}
        </div>
      )}

      <div className="controls-grid">
        {!inJail ? (
          <>
            <button
              onClick={handleRollDice}
              disabled={loading !== null || hasRolledDice}
              className="control-btn primary"
            >
              {loading === 'roll' ? 'Tirando...' : hasRolledDice ? '✅ Ya tiraste' : '🎲 Tirar Dados'}
            </button>
            <button
              onClick={handleBuyProperty}
              disabled={loading !== null}
              className="control-btn secondary"
            >
              {loading === 'buy' ? 'Comprando...' : '💰 Comprar Propiedad'}
            </button>
          </>
        ) : (
          <>
            <button
              onClick={handlePayJail}
              disabled={loading !== null}
              className="control-btn primary"
            >
              {loading === 'payJail' ? 'Pagando...' : '💵 Pagar $50'}
            </button>
            {hasGetOutOfJailCard && (
              <button
                onClick={handleUseJailCard}
                disabled={loading !== null}
                className="control-btn secondary"
              >
                {loading === 'useCard' ? 'Usando...' : '🃏 Usar Carta'}
              </button>
            )}
            <button
              onClick={handleRollDice}
              disabled={loading !== null}
              className="control-btn"
            >
              {loading === 'roll' ? 'Tirando...' : '🎲 Intentar Dobles'}
            </button>
          </>
        )}

        <button
          onClick={handleEndTurn}
          disabled={loading !== null}
          className="control-btn"
        >
          {loading === 'endTurn' ? 'Terminando...' : '✅ Terminar Turno'}
        </button>
      </div>
    </div>
  );
}


