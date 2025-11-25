import { useEffect, useRef, useState, useCallback } from 'react';
import { API_ENDPOINTS } from '../config/api';

export interface WebSocketEvent {
  type: string;
  event: string;
  game_id?: string;
  [key: string]: any;
}

export interface UseWebSocketReturn {
  socket: WebSocket | null;
  isConnected: boolean;
  lastMessage: WebSocketEvent | null;
  sendMessage: (message: any) => void;
  connect: () => void;
  disconnect: () => void;
}

export const useWebSocket = (gameId: string | null): UseWebSocketReturn => {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketEvent | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const isConnectingRef = useRef(false);
  const gameIdRef = useRef<string | null>(gameId);

  // Actualizar la referencia del gameId
  useEffect(() => {
    gameIdRef.current = gameId;
  }, [gameId]);

  const connect = useCallback(() => {
    if (!gameIdRef.current || isConnectingRef.current) return;
    
    // Si ya hay una conexión abierta, no crear otra
    if (socket && socket.readyState === WebSocket.OPEN) {
      return;
    }

    isConnectingRef.current = true;

    try {
      const ws = new WebSocket(API_ENDPOINTS.WS_GAME(gameIdRef.current));

      ws.onopen = () => {
        console.log('WebSocket conectado');
        setIsConnected(true);
        setSocket(ws);
        reconnectAttempts.current = 0;
        isConnectingRef.current = false;
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
          console.log('Mensaje WebSocket recibido:', data);
        } catch (error) {
          console.error('Error parseando mensaje WebSocket:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('Error WebSocket:', error);
        isConnectingRef.current = false;
      };

      ws.onclose = (event) => {
        console.log('WebSocket desconectado', event.code, event.reason);
        setIsConnected(false);
        setSocket(null);
        isConnectingRef.current = false;

        // Solo intentar reconectar si fue una desconexión inesperada (no código 1000)
        // y si el gameId no ha cambiado
        if (event.code !== 1000 && gameIdRef.current) {
          if (reconnectAttempts.current < maxReconnectAttempts) {
            reconnectAttempts.current += 1;
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
            reconnectTimeoutRef.current = setTimeout(() => {
              console.log(`Intentando reconectar (${reconnectAttempts.current}/${maxReconnectAttempts})...`);
              if (gameIdRef.current) {
                connect();
              }
            }, delay);
          } else {
            console.error('Máximo de intentos de reconexión alcanzado');
          }
        }
      };

      setSocket(ws);
    } catch (error) {
      console.error('Error creando WebSocket:', error);
      isConnectingRef.current = false;
    }
  }, [socket]);

  const disconnect = useCallback(() => {
    // Cancelar cualquier intento de reconexión
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    // Cerrar la conexión si existe
    if (socket) {
      socket.close(1000, 'Desconexión manual'); // Código 1000 = cierre normal
      setSocket(null);
      setIsConnected(false);
    }
    
    isConnectingRef.current = false;
    reconnectAttempts.current = 0;
  }, [socket]);

  const sendMessage = useCallback(
    (message: any) => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(message));
      } else {
        console.warn('WebSocket no está conectado');
      }
    },
    [socket]
  );

  // Efecto principal: conectar cuando hay gameId, desconectar cuando cambia o se desmonta
  useEffect(() => {
    if (gameId) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId]); // Solo dependemos de gameId, no de connect/disconnect

  // Ping periódico para mantener la conexión
  useEffect(() => {
    if (!isConnected || !socket) return;

    const pingInterval = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        sendMessage({
          type: 'ping',
          timestamp: new Date().toISOString(),
        });
      }
    }, 30000); // Cada 30 segundos

    return () => clearInterval(pingInterval);
  }, [isConnected, socket, sendMessage]);

  return {
    socket,
    isConnected,
    lastMessage,
    sendMessage,
    connect,
    disconnect,
  };
};

