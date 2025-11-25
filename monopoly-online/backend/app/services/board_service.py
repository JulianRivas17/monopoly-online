# app/services/board_service.py
from app.game.models import PropertyTile, CardTile, TaxTile, GoTile, GoToJailTile, JailTile
from app.game.engine import GameEngine

class BoardService:

    def __init__(self, engine: GameEngine):
        self.engine = engine

    def initialize_board(self):
        """
        Construye un tablero clásico simplificado de 10 casillas.
        """
        self.engine.board = [
            GoTile(0, "GO"),
            PropertyTile(1, "Calle Azul", price=100, rent=10),
            CardTile(2, "Suerte"),
            PropertyTile(3, "Calle Verde", price=120, rent=12),
            TaxTile(4, "Impuesto", amount=75),
            JailTile(5, "Carcel"),
            PropertyTile(6, "Centro Comercial", price=200, rent=25),
            CardTile(7, "Caja Comunitaria"),
            GoToJailTile(8, "Ir a Cárcel"),
            PropertyTile(9, "Calle Roja", price=150, rent=15)
        ]
