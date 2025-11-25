import { useEffect, useState } from 'react';
import './DiceModal.css';

interface DiceModalProps {
  isOpen: boolean;
  playerName: string;
  dice1: number | null;
  dice2: number | null;
  total: number | null;
  onClose: () => void;
}

export default function DiceModal({ isOpen, playerName, dice1, dice2, total, onClose }: DiceModalProps) {
  const [rolling, setRolling] = useState(true);
  const [displayDice1, setDisplayDice1] = useState<number>(1);
  const [displayDice2, setDisplayDice2] = useState<number>(1);

  useEffect(() => {
    if (isOpen && dice1 !== null && dice2 !== null) {
      setRolling(true);
      
      // Animación de dados rodando
      const rollInterval = setInterval(() => {
        setDisplayDice1(Math.floor(Math.random() * 6) + 1);
        setDisplayDice2(Math.floor(Math.random() * 6) + 1);
      }, 100);

      // Después de 1.5 segundos, mostrar el resultado real
      setTimeout(() => {
        clearInterval(rollInterval);
        setDisplayDice1(dice1);
        setDisplayDice2(dice2);
        setRolling(false);
      }, 1500);
    }
  }, [isOpen, dice1, dice2]);

  if (!isOpen) return null;

  const getDiceFace = (value: number) => {
    const dots = [
      [], // 0 (no usado)
      [[0.5, 0.5]], // 1
      [[0.25, 0.25], [0.75, 0.75]], // 2
      [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], // 3
      [[0.25, 0.25], [0.25, 0.75], [0.75, 0.25], [0.75, 0.75]], // 4
      [[0.25, 0.25], [0.25, 0.75], [0.5, 0.5], [0.75, 0.25], [0.75, 0.75]], // 5
      [[0.25, 0.25], [0.25, 0.5], [0.25, 0.75], [0.75, 0.25], [0.75, 0.5], [0.75, 0.75]], // 6
    ];
    return dots[value] || [];
  };

  return (
    <div className="dice-modal-overlay" onClick={onClose}>
      <div className="dice-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="dice-modal-header">
          <h2>{playerName} tiró los dados</h2>
        </div>
        <div className="dice-container">
          <div className={`dice ${rolling ? 'rolling' : ''}`}>
            <div className="dice-face">
              {getDiceFace(displayDice1).map((dot, i) => (
                <div
                  key={i}
                  className="dice-dot"
                  style={{
                    left: `${dot[0] * 100}%`,
                    top: `${dot[1] * 100}%`,
                  }}
                />
              ))}
            </div>
          </div>
          <span className="dice-plus">+</span>
          <div className={`dice ${rolling ? 'rolling' : ''}`}>
            <div className="dice-face">
              {getDiceFace(displayDice2).map((dot, i) => (
                <div
                  key={i}
                  className="dice-dot"
                  style={{
                    left: `${dot[0] * 100}%`,
                    top: `${dot[1] * 100}%`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        {!rolling && total !== null && (
          <div className="dice-result">
            <div className="result-total">
              <span className="result-label">Total:</span>
              <span className="result-value">{total}</span>
            </div>
          </div>
        )}
        {!rolling && (
          <button className="dice-modal-close" onClick={onClose}>
            Cerrar
          </button>
        )}
      </div>
    </div>
  );
}



