from pydantic import BaseModel

class Player(BaseModel):
    id: str
    name: str
    position: int = 0
    money: int = 1500
    in_jail: bool = False
    jail_turns: int = 0  # Número de turnos en la cárcel
    get_out_of_jail_cards: int = 0  # Número de cartas "salir de cárcel" que tiene
