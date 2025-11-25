from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.game_routes import router as game_router
from app.websockets.game_ws import websocket_endpoint

app = FastAPI(title="Monopoly Online API")

# Configurar CORS
origins = [
    "http://localhost:5173",  # Vite dev server
    "http://localhost:5174",  # Vite dev server (puerto alternativo)
    "http://localhost:3000",  # React dev server alternativo
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
    expose_headers=["*"],
)

app.include_router(game_router, prefix="/api/v1")

@app.websocket("/ws/game/{game_id}")
async def websocket_game(websocket: WebSocket, game_id: str):
    """Endpoint WebSocket para conexiones en tiempo real a un juego"""
    await websocket_endpoint(websocket, game_id)

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.get("/")
def root():
    return {"message": "Bienvenido a la API de Monopoly Online"}
