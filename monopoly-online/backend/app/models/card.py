from pydantic import BaseModel
from typing import Optional, Literal

class Card(BaseModel):
    """Carta del juego con su efecto"""
    text: str
    effect_type: Literal["money", "move", "jail", "get_out_of_jail"]
    # Para efecto de dinero
    money_change: Optional[int] = None  # Positivo para ganar, negativo para perder
    # Para efecto de movimiento
    move_to_position: Optional[int] = None
    # Para efecto de cárcel
    go_to_jail: Optional[bool] = None
    # Para carta de salir de cárcel
    get_out_of_jail_card: Optional[bool] = None

