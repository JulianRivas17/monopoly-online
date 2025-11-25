# app/services/player_service.py

from app.game.models import Player


class PlayerService:

    def create_player(self, name: str) -> Player:
        return Player(name=name)

    def update_money(self, player: Player, amount: int):
        player.money += amount

    def move_player(self, player: Player, steps: int):
        player.position = (player.position + steps) % 40
