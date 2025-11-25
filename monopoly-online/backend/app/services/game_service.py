import random
from uuid import uuid4
from typing import Optional, List, Dict
from app.models.game import Game
from app.models.player import Player
from app.models.tile import Tile, PropertyTile
from app.models.card import Card
from app.schemas.game_schemas import GameState, PlayerState, BoardTile, RollResult, TileDTO, CardResult, WinnerInfo, GameSummary

# Memoria temporal (más adelante usaremos Redis)
GAMES = {}

# Mazos de cartas por juego (game_id -> {deck_name -> [cards]})
CARD_DECKS: Dict[str, Dict[str, List[Card]]] = {}

def _initialize_chance_deck() -> List[Card]:
    """Inicializa el mazo de cartas de Suerte"""
    return [
        Card(text="Avanza hasta Salida", effect_type="move", move_to_position=0),
        Card(text="Avanza hasta la Avenida Illinois", effect_type="move", move_to_position=24),
        Card(text="Avanza hasta la Plaza San Carlos", effect_type="move", move_to_position=11),
        Card(text="Avanza hasta el Ferrocarril más cercano", effect_type="move", move_to_position=5),  # Simplificado
        Card(text="Avanza hasta la utilidad más cercana", effect_type="move", move_to_position=12),  # Simplificado
        Card(text="Recibe $50 del banco", effect_type="money", money_change=50),
        Card(text="Recibe $100 del banco", effect_type="money", money_change=100),
        Card(text="Recibe $150 del banco", effect_type="money", money_change=150),
        Card(text="Paga $15 de impuestos", effect_type="money", money_change=-15),
        Card(text="Paga $50 de impuestos", effect_type="money", money_change=-50),
        Card(text="Paga $100 de impuestos", effect_type="money", money_change=-100),
        Card(text="Paga $150 de reparaciones", effect_type="money", money_change=-150),
        Card(text="Ve a la Cárcel", effect_type="jail", go_to_jail=True),
        Card(text="Sal de la Cárcel gratis", effect_type="get_out_of_jail", get_out_of_jail_card=True),
        Card(text="Retrocede 3 casillas", effect_type="move", move_to_position=-3),  # Se calculará dinámicamente
    ]

def _initialize_community_chest_deck() -> List[Card]:
    """Inicializa el mazo de cartas de Caja de Comunidad"""
    return [
        Card(text="Avanza hasta Salida", effect_type="move", move_to_position=0),
        Card(text="Recibe $200 del banco", effect_type="money", money_change=200),
        Card(text="Recibe $100 del banco", effect_type="money", money_change=100),
        Card(text="Recibe $50 del banco", effect_type="money", money_change=50),
        Card(text="Recibe $25 del banco", effect_type="money", money_change=25),
        Card(text="Recibe $10 del banco", effect_type="money", money_change=10),
        Card(text="Paga $100 de impuestos", effect_type="money", money_change=-100),
        Card(text="Paga $50 de impuestos", effect_type="money", money_change=-50),
        Card(text="Paga $25 de impuestos", effect_type="money", money_change=-25),
        Card(text="Paga $20 de reparaciones", effect_type="money", money_change=-20),
        Card(text="Paga $40 de reparaciones", effect_type="money", money_change=-40),
        Card(text="Paga $115 de reparaciones", effect_type="money", money_change=-115),
        Card(text="Ve a la Cárcel", effect_type="jail", go_to_jail=True),
        Card(text="Sal de la Cárcel gratis", effect_type="get_out_of_jail", get_out_of_jail_card=True),
        Card(text="Cumpleaños: Recibe $10 de cada jugador", effect_type="money", money_change=10),  # Simplificado
    ]

def _initialize_card_decks(game_id: str):
    """Inicializa los mazos de cartas para un juego"""
    if game_id not in CARD_DECKS:
        # Crear copias de los mazos y barajarlos
        chance_deck = _initialize_chance_deck().copy()
        community_chest_deck = _initialize_community_chest_deck().copy()
        random.shuffle(chance_deck)
        random.shuffle(community_chest_deck)
        
        CARD_DECKS[game_id] = {
            "luck": chance_deck,  # Suerte
            "chest": community_chest_deck  # Caja de Comunidad
        }

def _initialize_properties() -> dict[int, PropertyTile]:
    """Inicializa las propiedades del tablero con sus datos base"""
    properties = {
        1: PropertyTile(index=1, name="Calle Mediterránea", type="property", price=60, base_rent=2, color_group="marrón"),
        3: PropertyTile(index=3, name="Calle Báltica", type="property", price=60, base_rent=4, color_group="marrón"),
        5: PropertyTile(index=5, name="Ferrocarril Reading", type="property", price=200, base_rent=25, color_group="ferrocarril"),
        6: PropertyTile(index=6, name="Calle Oriental", type="property", price=100, base_rent=6, color_group="celeste"),
        8: PropertyTile(index=8, name="Calle Vermont", type="property", price=100, base_rent=6, color_group="celeste"),
        9: PropertyTile(index=9, name="Calle Connecticut", type="property", price=120, base_rent=8, color_group="celeste"),
        11: PropertyTile(index=11, name="Plaza San Carlos", type="property", price=140, base_rent=10, color_group="rosa"),
        12: PropertyTile(index=12, name="Compañía Eléctrica", type="property", price=150, base_rent=0, color_group="servicio"),
        13: PropertyTile(index=13, name="Avenida de los Estados", type="property", price=140, base_rent=10, color_group="rosa"),
        14: PropertyTile(index=14, name="Avenida Virginia", type="property", price=160, base_rent=12, color_group="rosa"),
        15: PropertyTile(index=15, name="Ferrocarril Pensilvania", type="property", price=200, base_rent=25, color_group="ferrocarril"),
        16: PropertyTile(index=16, name="Plaza San Jaime", type="property", price=180, base_rent=14, color_group="naranja"),
        18: PropertyTile(index=18, name="Avenida Tennessee", type="property", price=180, base_rent=14, color_group="naranja"),
        19: PropertyTile(index=19, name="Avenida Nueva York", type="property", price=200, base_rent=16, color_group="naranja"),
        21: PropertyTile(index=21, name="Avenida Kentucky", type="property", price=220, base_rent=18, color_group="rojo"),
        23: PropertyTile(index=23, name="Avenida Indiana", type="property", price=220, base_rent=18, color_group="rojo"),
        24: PropertyTile(index=24, name="Avenida Illinois", type="property", price=240, base_rent=20, color_group="rojo"),
        25: PropertyTile(index=25, name="Ferrocarril B&O", type="property", price=200, base_rent=25, color_group="ferrocarril"),
        26: PropertyTile(index=26, name="Avenida Atlántico", type="property", price=260, base_rent=22, color_group="amarillo"),
        27: PropertyTile(index=27, name="Avenida Ventnor", type="property", price=260, base_rent=22, color_group="amarillo"),
        28: PropertyTile(index=28, name="Compañía de Agua", type="property", price=150, base_rent=0, color_group="servicio"),
        29: PropertyTile(index=29, name="Jardines Marvin", type="property", price=280, base_rent=24, color_group="amarillo"),
        31: PropertyTile(index=31, name="Avenida Pacífico", type="property", price=300, base_rent=26, color_group="verde"),
        32: PropertyTile(index=32, name="Avenida Carolina del Norte", type="property", price=300, base_rent=26, color_group="verde"),
        34: PropertyTile(index=34, name="Avenida Pensilvania", type="property", price=320, base_rent=28, color_group="verde"),
        35: PropertyTile(index=35, name="Ferrocarril de Short Line", type="property", price=200, base_rent=25, color_group="ferrocarril"),
        37: PropertyTile(index=37, name="Parque del Paseo", type="property", price=350, base_rent=35, color_group="azul"),
        39: PropertyTile(index=39, name="Avenida del Parque", type="property", price=400, base_rent=50, color_group="azul"),
    }
    return properties

def _create_board() -> list[BoardTile]:
    """Crea el tablero básico de Monopoly con 40 casillas"""
    board = [
        BoardTile(index=0, name="Salida", type="go"),
        BoardTile(index=1, name="Calle Mediterránea", type="property", price=60, rent=2),
        BoardTile(index=2, name="Caja de Comunidad", type="community_chest"),
        BoardTile(index=3, name="Calle Báltica", type="property", price=60, rent=4),
        BoardTile(index=4, name="Impuesto sobre la Renta", type="tax"),
        BoardTile(index=5, name="Ferrocarril Reading", type="property", price=200, rent=25),
        BoardTile(index=6, name="Calle Oriental", type="property", price=100, rent=6),
        BoardTile(index=7, name="Suerte", type="chance"),
        BoardTile(index=8, name="Calle Vermont", type="property", price=100, rent=6),
        BoardTile(index=9, name="Calle Connecticut", type="property", price=120, rent=8),
        BoardTile(index=10, name="Cárcel", type="jail"),
        BoardTile(index=11, name="Plaza San Carlos", type="property", price=140, rent=10),
        BoardTile(index=12, name="Compañía Eléctrica", type="property", price=150, rent=0),
        BoardTile(index=13, name="Avenida de los Estados", type="property", price=140, rent=10),
        BoardTile(index=14, name="Avenida Virginia", type="property", price=160, rent=12),
        BoardTile(index=15, name="Ferrocarril Pensilvania", type="property", price=200, rent=25),
        BoardTile(index=16, name="Plaza San Jaime", type="property", price=180, rent=14),
        BoardTile(index=17, name="Caja de Comunidad", type="community_chest"),
        BoardTile(index=18, name="Avenida Tennessee", type="property", price=180, rent=14),
        BoardTile(index=19, name="Avenida Nueva York", type="property", price=200, rent=16),
        BoardTile(index=20, name="Parada Gratuita", type="go"),
        BoardTile(index=21, name="Avenida Kentucky", type="property", price=220, rent=18),
        BoardTile(index=22, name="Suerte", type="chance"),
        BoardTile(index=23, name="Avenida Indiana", type="property", price=220, rent=18),
        BoardTile(index=24, name="Avenida Illinois", type="property", price=240, rent=20),
        BoardTile(index=25, name="Ferrocarril B&O", type="property", price=200, rent=25),
        BoardTile(index=26, name="Avenida Atlántico", type="property", price=260, rent=22),
        BoardTile(index=27, name="Avenida Ventnor", type="property", price=260, rent=22),
        BoardTile(index=28, name="Compañía de Agua", type="property", price=150, rent=0),
        BoardTile(index=29, name="Jardines Marvin", type="property", price=280, rent=24),
        BoardTile(index=30, name="Ir a la Cárcel", type="go_to_jail"),
        BoardTile(index=31, name="Avenida Pacífico", type="property", price=300, rent=26),
        BoardTile(index=32, name="Avenida Carolina del Norte", type="property", price=300, rent=26),
        BoardTile(index=33, name="Caja de Comunidad", type="community_chest"),
        BoardTile(index=34, name="Avenida Pensilvania", type="property", price=320, rent=28),
        BoardTile(index=35, name="Ferrocarril de Short Line", type="property", price=200, rent=25),
        BoardTile(index=36, name="Suerte", type="chance"),
        BoardTile(index=37, name="Parque del Paseo", type="property", price=350, rent=35),
        BoardTile(index=38, name="Impuesto de Lujo", type="tax"),
        BoardTile(index=39, name="Avenida del Parque", type="property", price=400, rent=50),
    ]
    return board

def create_game(player_names: list[str], player_pieces: list[str] = None, player_ids: list[str] = None) -> Game:
    """Crea un nuevo juego con los nombres de jugadores proporcionados"""
    game_id = str(uuid4())
    
    # Si no se proporcionan fichas, usar None
    if player_pieces is None:
        player_pieces = [None] * len(player_names)
    
    # Si no se proporcionan IDs, generar nuevos
    if player_ids is None:
        player_ids = [str(uuid4()) for _ in player_names]
    
    players = [
        Player(id=player_ids[i], name=name, piece=player_pieces[i])
        for i, name in enumerate(player_names)
    ]
    
    # Establecer el primer jugador como current_player si hay jugadores
    current_player_id = players[0].id if players else None
    
    # Inicializar propiedades
    properties = _initialize_properties()
    
    # Inicializar mazos de cartas
    _initialize_card_decks(game_id)
    
    game = Game(
        id=game_id, 
        players=players,
        status="lobby",
        current_player_id=current_player_id,
        properties=properties
    )
    GAMES[game_id] = game
    
    return game

def get_game(game_id: str) -> Game | None:
    """Obtiene un juego por su ID"""
    return GAMES.get(game_id)

class GameService:
    """Servicio para operaciones del juego"""
    
    @staticmethod
    def move_player(request):
        """Mueve un jugador en el tablero"""
        game = GAMES.get(request.game_id)
        if not game:
            raise Exception("Game not found")
        
        # Convertir Game a dict temporalmente para compatibilidad
        game_dict = {
            "id": game.id,
            "players": [{"id": p.id, "name": p.name, "position": p.position, "money": p.money} for p in game.players],
            "board_size": 40
        }
        
        player = next((p for p in game_dict["players"] if p["id"] == request.player_id), None)
        if not player:
            raise Exception("Player not found")
        
        board_size = game_dict["board_size"]
        
        old_position = player["position"]
        new_position = (old_position + request.steps) % board_size
        passed_go = new_position < old_position
        
        player["position"] = new_position
        
        if passed_go:
            player["money"] += 200  # premio por pasar salida
        
        # Actualizar el objeto Game
        game_player = next((p for p in game.players if p.id == request.player_id), None)
        if game_player:
            game_player.position = new_position
            game_player.money = player["money"]
        
        return {
            "game_id": request.game_id,
            "player_id": request.player_id,
            "old_position": old_position,
            "new_position": new_position,
            "passed_go": passed_go,
            "money": player["money"]
        }
    
    @staticmethod
    def start_game(game_id: str) -> dict:
        """Inicia el juego cambiando el status a 'running'"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        if game.status != "lobby":
            raise ValueError("El juego ya ha sido iniciado")
        
        if len(game.players) < 2:
            raise ValueError("Se necesitan al menos 2 jugadores para iniciar el juego")
        
        game.status = "running"
        if not game.current_player_id and game.players:
            game.current_player_id = game.players[0].id
        
        return {
            "game_id": game_id,
            "status": game.status,
            "current_player_id": game.current_player_id,
            "message": "Juego iniciado correctamente"
        }
    
    @staticmethod
    def get_game_state(game_id: str) -> Optional[GameState]:
        """Obtiene el estado completo del juego"""
        game = GAMES.get(game_id)
        if not game:
            return None
        
        # Convertir jugadores a PlayerState
        players_state = [
            PlayerState(
                id=p.id,
                name=p.name,
                position=p.position,
                money=p.money,
                in_jail=p.in_jail,
                jail_turns=p.jail_turns,
                get_out_of_jail_cards=p.get_out_of_jail_cards,
                piece=p.piece,
                has_rolled_dice=p.has_rolled_dice
            )
            for p in game.players
        ]
        
        # Obtener el tablero
        board = _create_board()
        
        # Crear el estado del juego
        game_state = GameState(
            game_id=game.id,
            status=game.status,
            current_player_id=game.current_player_id,
            players=players_state,
            board=board,
            log=[]  # Por ahora vacío, se puede expandir después
        )
        
        return game_state
    
    @staticmethod
    def roll_dice(game_id: str, player_id: str) -> RollResult:
        """Tira los dados, calcula los pasos y mueve al jugador"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar que el jugador no haya tirado los dados ya en este turno
        if player.has_rolled_dice:
            raise ValueError("Ya tiraste los dados en este turno")
        
        # Generar dos dados aleatorios (1-6)
        dice_1 = random.randint(1, 6)
        dice_2 = random.randint(1, 6)
        total = dice_1 + dice_2
        is_doubles = dice_1 == dice_2
        
        # Guardar posición anterior
        old_position = player.position
        
        # Si el jugador está en la cárcel
        if player.in_jail:
            if is_doubles:
                # Sale de la cárcel con dobles
                player.in_jail = False
                player.jail_turns = 0
                # Mover con los dados
                board_size = 40
                new_position = (old_position + total) % board_size
                passed_go = new_position < old_position or (old_position + total) >= board_size
                player.position = new_position
                if passed_go:
                    player.money += 200
            else:
                # No salió, incrementar turnos en cárcel
                player.jail_turns += 1
                # Si lleva 3 turnos, debe pagar (pero no lo forzamos aquí)
                new_position = old_position
                passed_go = False
        else:
            # Jugador normal, mover normalmente
            board_size = 40
            new_position = (old_position + total) % board_size
            passed_go = new_position < old_position or (old_position + total) >= board_size
            player.position = new_position
            
            # Si pasó por salida, dar $200
            if passed_go:
                player.money += 200
        
        # Marcar que el jugador ya tiró los dados en este turno
        player.has_rolled_dice = True
        
        return RollResult(
            game_id=game_id,
            player_id=player_id,
            dice_1=dice_1,
            dice_2=dice_2,
            total=total,
            old_position=old_position,
            new_position=new_position,
            passed_go=passed_go,
            money=player.money
        )
    
    @staticmethod
    def end_turn(game_id: str, player_id: str) -> dict:
        """Termina el turno del jugador actual y avanza al siguiente"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Encontrar el índice del jugador actual
        current_index = next(
            (i for i, p in enumerate(game.players) if p.id == player_id),
            None
        )
        
        if current_index is None:
            raise ValueError("Jugador no encontrado en la lista")
        
        # Avanzar al siguiente jugador activo (circular, saltando bancarrotas)
        active_players = [p for p in game.players if p.money > 0]
        
        if len(active_players) <= 1:
            # Solo queda un jugador o ninguno, el juego terminó
            winner_info = GameService.check_game_over(game_id)
            if winner_info:
                game.current_player_id = winner_info.winner_id
            else:
                game.current_player_id = None
        else:
            # Buscar el siguiente jugador activo
            next_index = (current_index + 1) % len(game.players)
            attempts = 0
            while game.players[next_index].money <= 0 and attempts < len(game.players):
                next_index = (next_index + 1) % len(game.players)
                attempts += 1
            
            next_player = game.players[next_index]
            game.current_turn += 1
            game.current_player_id = next_player.id
            
            # Resetear el flag de tirada de dados para el nuevo jugador
            next_player.has_rolled_dice = False
            
            # Verificar si el juego terminó después del cambio
            GameService.check_game_over(game_id)
        
        return {
            "game_id": game_id,
            "previous_player_id": player_id,
            "current_player_id": game.current_player_id,
            "turn": game.current_turn,
            "status": game.status
        }
    
    @staticmethod
    def get_board(game_id: str) -> List[TileDTO]:
        """Obtiene el tablero completo con el estado de las propiedades"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        board_tiles = _create_board()
        tiles_dto = []
        
        for tile in board_tiles:
            tile_dto = TileDTO(
                index=tile.index,
                name=tile.name,
                type=tile.type,
                price=tile.price,
                base_rent=tile.rent
            )
            
            # Si es una propiedad, agregar información adicional
            if tile.type == "property" and tile.index in game.properties:
                prop = game.properties[tile.index]
                tile_dto.owner_id = prop.owner_id
                tile_dto.houses = prop.houses
                tile_dto.hotel = prop.hotel
                tile_dto.color_group = prop.color_group
                tile_dto.price = prop.price
                tile_dto.base_rent = prop.base_rent
            
            tiles_dto.append(tile_dto)
        
        return tiles_dto
    
    @staticmethod
    def buy_property(game_id: str, player_id: str, tile_index: int) -> dict:
        """Compra una propiedad"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar que la casilla es una propiedad
        if tile_index not in game.properties:
            raise ValueError("La casilla no es una propiedad")
        
        property_tile = game.properties[tile_index]
        
        # Validar que la propiedad está libre
        if property_tile.owner_id is not None:
            raise ValueError("La propiedad ya tiene dueño")
        
        # Validar que el jugador tiene dinero suficiente
        if player.money < property_tile.price:
            raise ValueError("No tienes dinero suficiente para comprar esta propiedad")
        
        # Validar que el jugador está en esa casilla
        if player.position != tile_index:
            raise ValueError("No estás en esa casilla")
        
        # Comprar la propiedad
        property_tile.owner_id = player_id
        player.money -= property_tile.price
        
        return {
            "game_id": game_id,
            "player_id": player_id,
            "tile_index": tile_index,
            "property_name": property_tile.name,
            "price_paid": property_tile.price,
            "remaining_money": player.money
        }
    
    @staticmethod
    def build_house(game_id: str, player_id: str, tile_index: int) -> dict:
        """Construye una casa en una propiedad"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar que la casilla es una propiedad
        if tile_index not in game.properties:
            raise ValueError("La casilla no es una propiedad")
        
        property_tile = game.properties[tile_index]
        
        # Validar que el jugador es el dueño
        if property_tile.owner_id != player_id:
            raise ValueError("No eres el dueño de esta propiedad")
        
        # Validar que no tiene hotel
        if property_tile.hotel:
            raise ValueError("Esta propiedad ya tiene hotel, no se pueden construir más casas")
        
        # Validar límite de casas (máximo 4 antes de hotel)
        if property_tile.houses >= 4:
            raise ValueError("Ya tienes el máximo de casas, construye un hotel")
        
        # Coste de construcción (simplificado: 50% del precio de la propiedad)
        house_cost = property_tile.price // 2
        
        # Validar que tiene dinero suficiente
        if player.money < house_cost:
            raise ValueError(f"No tienes dinero suficiente. Coste: ${house_cost}")
        
        # TODO: Validar que tiene todas las propiedades del mismo color (regla de Monopoly)
        # Por ahora lo omitimos para simplificar
        
        # Construir la casa
        property_tile.houses += 1
        player.money -= house_cost
        
        return {
            "game_id": game_id,
            "player_id": player_id,
            "tile_index": tile_index,
            "property_name": property_tile.name,
            "houses": property_tile.houses,
            "house_cost": house_cost,
            "remaining_money": player.money
        }
    
    @staticmethod
    def build_hotel(game_id: str, player_id: str, tile_index: int) -> dict:
        """Construye un hotel en una propiedad"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar que la casilla es una propiedad
        if tile_index not in game.properties:
            raise ValueError("La casilla no es una propiedad")
        
        property_tile = game.properties[tile_index]
        
        # Validar que el jugador es el dueño
        if property_tile.owner_id != player_id:
            raise ValueError("No eres el dueño de esta propiedad")
        
        # Validar que ya tiene hotel
        if property_tile.hotel:
            raise ValueError("Esta propiedad ya tiene hotel")
        
        # Validar que tiene 4 casas
        if property_tile.houses < 4:
            raise ValueError("Necesitas 4 casas antes de construir un hotel")
        
        # Coste del hotel (simplificado: igual al precio de la propiedad)
        hotel_cost = property_tile.price
        
        # Validar que tiene dinero suficiente
        if player.money < hotel_cost:
            raise ValueError(f"No tienes dinero suficiente. Coste: ${hotel_cost}")
        
        # Construir el hotel
        property_tile.hotel = True
        property_tile.houses = 0  # Resetear casas al construir hotel
        player.money -= hotel_cost
        
        return {
            "game_id": game_id,
            "player_id": player_id,
            "tile_index": tile_index,
            "property_name": property_tile.name,
            "hotel": property_tile.hotel,
            "hotel_cost": hotel_cost,
            "remaining_money": player.money
        }
    
    @staticmethod
    def draw_card(game_id: str, player_id: str, deck: str) -> CardResult:
        """Roba una carta del mazo especificado y aplica su efecto"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar el mazo
        if deck not in ["luck", "chest"]:
            raise ValueError("Mazo inválido. Debe ser 'luck' o 'chest'")
        
        # Asegurar que los mazos están inicializados
        if game_id not in CARD_DECKS:
            _initialize_card_decks(game_id)
        
        # Obtener el mazo
        deck_cards = CARD_DECKS[game_id].get(deck)
        if not deck_cards or len(deck_cards) == 0:
            # Si el mazo está vacío, reinicializarlo
            if deck == "luck":
                deck_cards = _initialize_chance_deck()
                random.shuffle(deck_cards)
            else:
                deck_cards = _initialize_community_chest_deck()
                random.shuffle(deck_cards)
            CARD_DECKS[game_id][deck] = deck_cards
        
        # Robar una carta (del principio del mazo)
        card = deck_cards.pop(0)
        
        # Guardar estado inicial
        old_position = player.position
        old_money = player.money
        went_to_jail = False
        got_out_of_jail_card = False
        new_position = old_position
        money_change = 0
        
        # Aplicar el efecto de la carta
        if card.effect_type == "money":
            money_change = card.money_change or 0
            player.money += money_change
            if player.money < 0:
                player.money = 0  # No permitir dinero negativo
        
        elif card.effect_type == "move":
            if card.move_to_position is not None:
                if card.move_to_position == -3:
                    # Retroceder 3 casillas
                    new_position = (old_position - 3) % 40
                    player.position = new_position
                elif card.move_to_position == 0:
                    # Ir a Salida
                    new_position = 0
                    player.position = new_position
                    # Si no estaba en salida, dar $200
                    if old_position != 0:
                        player.money += 200
                        money_change = 200
                else:
                    # Mover a posición específica
                    new_position = card.move_to_position
                    # Si pasó por salida (avanzó más allá de la posición 39), dar $200
                    if old_position != 0 and new_position < old_position:
                        player.money += 200
                        money_change = 200
                    player.position = new_position
        
        elif card.effect_type == "jail":
            if card.go_to_jail:
                player.position = 10  # Posición de cárcel
                player.in_jail = True
                player.jail_turns = 0  # Inicializar contador
                went_to_jail = True
                new_position = 10
        
        elif card.effect_type == "get_out_of_jail":
            if card.get_out_of_jail_card:
                player.get_out_of_jail_cards += 1
                got_out_of_jail_card = True
        
        # Retornar resultado
        return CardResult(
            game_id=game_id,
            player_id=player_id,
            card_text=card.text,
            old_position=old_position,
            new_position=new_position if new_position != old_position else None,
            money_change=money_change if money_change != 0 else None,
            old_money=old_money,
            new_money=player.money,
            went_to_jail=went_to_jail,
            got_out_of_jail_card=got_out_of_jail_card
        )
    
    @staticmethod
    def pay_jail(game_id: str, player_id: str) -> dict:
        """Paga para salir de la cárcel"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar que está en la cárcel
        if not player.in_jail:
            raise ValueError("No estás en la cárcel")
        
        # Coste para salir de la cárcel
        jail_fine = 50
        
        # Validar que tiene dinero suficiente
        if player.money < jail_fine:
            raise ValueError(f"No tienes dinero suficiente. Necesitas ${jail_fine}")
        
        # Pagar y salir de la cárcel
        player.money -= jail_fine
        player.in_jail = False
        player.jail_turns = 0
        
        return {
            "game_id": game_id,
            "player_id": player_id,
            "paid": jail_fine,
            "remaining_money": player.money,
            "in_jail": False
        }
    
    @staticmethod
    def use_get_out_of_jail_card(game_id: str, player_id: str) -> dict:
        """Usa una carta de salir de cárcel"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que es el turno del jugador
        if game.current_player_id != player_id:
            raise ValueError("No es el turno de este jugador")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar que está en la cárcel
        if not player.in_jail:
            raise ValueError("No estás en la cárcel")
        
        # Validar que tiene una carta
        if player.get_out_of_jail_cards < 1:
            raise ValueError("No tienes cartas de salir de cárcel")
        
        # Usar la carta y salir de la cárcel
        player.get_out_of_jail_cards -= 1
        player.in_jail = False
        player.jail_turns = 0
        
        return {
            "game_id": game_id,
            "player_id": player_id,
            "cards_remaining": player.get_out_of_jail_cards,
            "in_jail": False
        }
    
    @staticmethod
    def check_game_over(game_id: str) -> Optional[WinnerInfo]:
        """Verifica si el juego ha terminado y retorna información del ganador"""
        game = GAMES.get(game_id)
        if not game:
            return None
        
        # Contar jugadores activos (con dinero > 0)
        active_players = [p for p in game.players if p.money > 0]
        
        if len(active_players) == 1:
            # Hay un ganador
            winner = active_players[0]
            game.status = "finished"
            game.winner_id = winner.id
            game.winner_reason = "Último jugador con dinero"
            
            return WinnerInfo(
                winner_id=winner.id,
                winner_name=winner.name,
                reason=game.winner_reason
            )
        elif len(active_players) == 0:
            # Todos en bancarrota (empate)
            game.status = "finished"
            game.winner_id = None
            game.winner_reason = "Todos los jugadores en bancarrota"
            
            return None
        
        return None
    
    @staticmethod
    def declare_bankrupt(game_id: str, player_id: str, to_player_id: Optional[str] = None) -> dict:
        """Declara bancarrota de un jugador y transfiere sus bienes"""
        game = GAMES.get(game_id)
        if not game:
            raise ValueError("Game not found")
        
        # Validar que el jugador existe
        player = next((p for p in game.players if p.id == player_id), None)
        if not player:
            raise ValueError("Player not found")
        
        # Validar que el juego está en ejecución
        if game.status != "running":
            raise ValueError("El juego no está en ejecución")
        
        # Validar jugador acreedor si se especifica
        creditor = None
        if to_player_id:
            creditor = next((p for p in game.players if p.id == to_player_id), None)
            if not creditor:
                raise ValueError("Jugador acreedor no encontrado")
            if creditor.id == player_id:
                raise ValueError("No puedes declarar bancarrota a ti mismo")
        
        # Transferir propiedades
        properties_transferred = []
        for tile_index, property_tile in game.properties.items():
            if property_tile.owner_id == player_id:
                if creditor:
                    property_tile.owner_id = creditor.id
                    properties_transferred.append(tile_index)
                else:
                    # Devolver al banco (quitar dueño)
                    property_tile.owner_id = None
                    property_tile.houses = 0
                    property_tile.hotel = False
                    properties_transferred.append(tile_index)
        
        # Transferir dinero restante
        money_transferred = player.money
        if creditor and money_transferred > 0:
            creditor.money += money_transferred
        
        # Remover jugador de la lista activa (marcar dinero como 0)
        player.money = 0
        
        # Verificar si el juego terminó
        winner_info = GameService.check_game_over(game_id)
        
        return {
            "game_id": game_id,
            "player_id": player_id,
            "creditor_id": to_player_id,
            "money_transferred": money_transferred,
            "properties_transferred": properties_transferred,
            "game_finished": winner_info is not None,
            "winner": winner_info.dict() if winner_info else None
        }
    
    @staticmethod
    def list_games() -> List[GameSummary]:
        """Lista todos los juegos en memoria"""
        games_summary = []
        
        for game_id, game in GAMES.items():
            # Contar jugadores activos
            active_players = [p for p in game.players if p.money > 0]
            
            games_summary.append(GameSummary(
                game_id=game.id,
                status=game.status,
                players_count=len(active_players),
                current_player_id=game.current_player_id,
                turn=game.current_turn,
                winner_id=game.winner_id
            ))
        
        return games_summary
    
    @staticmethod
    def delete_game(game_id: str) -> dict:
        """Elimina un juego de la memoria"""
        if game_id not in GAMES:
            raise ValueError("Game not found")
        
        # Eliminar el juego
        del GAMES[game_id]
        
        # Eliminar los mazos de cartas asociados
        if game_id in CARD_DECKS:
            del CARD_DECKS[game_id]
        
        return {
            "game_id": game_id,
            "message": "Juego eliminado correctamente"
        }
