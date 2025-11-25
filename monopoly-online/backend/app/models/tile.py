from pydantic import BaseModel
from typing import Optional

class Tile(BaseModel):
    """Casilla base del tablero"""
    index: int
    name: str
    type: str  # "go" | "property" | "tax" | "jail" | "go_to_jail" | "chance" | "community_chest"

class PropertyTile(Tile):
    """Casilla de propiedad con información de compra y construcción"""
    price: int
    base_rent: int
    owner_id: Optional[str] = None
    houses: int = 0
    hotel: bool = False
    color_group: Optional[str] = None  # Para agrupar propiedades del mismo color


