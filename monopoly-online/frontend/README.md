# Monopoly Online - Frontend

Frontend de Monopoly Online construido con React, TypeScript y Vite.

## Características

- ✅ Interfaz moderna y responsive
- ✅ Conexión en tiempo real con WebSockets
- ✅ Visualización del tablero de Monopoly
- ✅ Información de jugadores en tiempo real
- ✅ Controles de juego (tirar dados, comprar propiedades, etc.)
- ✅ Integración completa con la API del backend

## Estructura del Proyecto

```
src/
├── components/       # Componentes reutilizables
│   ├── GameBoard.tsx    # Tablero del juego
│   ├── PlayerInfo.tsx   # Información de jugadores
│   └── GameControls.tsx # Controles del juego
├── pages/            # Páginas principales
│   ├── Lobby.tsx        # Página de creación de partida
│   └── Game.tsx        # Página del juego
├── services/         # Servicios API
│   └── api.ts          # Cliente API y tipos
├── hooks/            # Custom hooks
│   └── useWebSocket.ts # Hook para WebSocket
├── context/          # Context API
│   └── GameContext.tsx # Estado global del juego
└── config/          # Configuración
    └── api.ts         # URLs y endpoints
```

## Instalación

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

## Build

```bash
npm run build
```

## Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
```

## Uso

1. **Crear una partida**: Ingresa los nombres de los jugadores y crea una nueva partida
2. **Iniciar el juego**: Una vez creada, haz clic en "Iniciar Juego"
3. **Jugar**: Usa los controles para tirar dados, comprar propiedades, etc.
4. **Tiempo real**: Los cambios se sincronizan automáticamente con otros jugadores vía WebSocket

## Funcionalidades Implementadas

- ✅ Crear partidas
- ✅ Visualizar tablero
- ✅ Ver información de jugadores
- ✅ Tirar dados
- ✅ Comprar propiedades
- ✅ Construir casas/hoteles
- ✅ Manejo de cárcel
- ✅ WebSocket para actualizaciones en tiempo real
- ✅ Fin de juego y ganador
