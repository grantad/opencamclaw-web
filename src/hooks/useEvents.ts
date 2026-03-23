'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { CameraEvent } from '@/lib/api';

interface UseEventsOptions {
  cameraId?: string;
  types?: string[];
  maxEvents?: number;
  autoConnect?: boolean;
}

interface UseEventsReturn {
  events: CameraEvent[];
  connected: boolean;
  subscriberCount: number;
  connect: () => void;
  disconnect: () => void;
  clearEvents: () => void;
  sendCommand: (cmd: Record<string, unknown>) => void;
}

export function useEvents(opts: UseEventsOptions = {}): UseEventsReturn {
  const { cameraId, types, maxEvents = 200, autoConnect = true } = opts;
  const [events, setEvents] = useState<CameraEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout>>();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const wsBase = process.env.NEXT_PUBLIC_WS_URL ||
      (typeof window !== 'undefined'
        ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
        : 'ws://localhost:8000');

    const params = new URLSearchParams();
    if (cameraId) params.set('camera_id', cameraId);
    if (types?.length) params.set('types', types.join(','));

    const url = `${wsBase}/api/v1/ws/events${params.toString() ? `?${params}` : ''}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      // Request recent history on connect
      ws.send(JSON.stringify({ action: 'history', limit: 50 }));
    };

    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data);

        if (data.type === 'ping') {
          ws.send(JSON.stringify({ action: 'ping' }));
          return;
        }

        if (data.type === 'pong' || data.type === 'connected') return;

        if (data.type === 'history' && Array.isArray(data.events)) {
          setEvents((prev) => {
            const merged = [...data.events, ...prev];
            const seen = new Set<string>();
            return merged
              .filter((e) => {
                if (seen.has(e.id)) return false;
                seen.add(e.id);
                return true;
              })
              .slice(0, maxEvents);
          });
          return;
        }

        if (data.type === 'status') {
          setSubscriberCount(data.total_subscribers ?? 0);
          return;
        }

        // Regular event
        if (data.id && data.type) {
          setEvents((prev) => [data, ...prev].slice(0, maxEvents));
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onclose = () => {
      setConnected(false);
      // Auto-reconnect after 3s
      reconnectRef.current = setTimeout(() => {
        if (autoConnect) connect();
      }, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [cameraId, types, maxEvents, autoConnect]);

  const disconnect = useCallback(() => {
    clearTimeout(reconnectRef.current);
    wsRef.current?.close();
    wsRef.current = null;
    setConnected(false);
  }, []);

  const clearEvents = useCallback(() => setEvents([]), []);

  const sendCommand = useCallback((cmd: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(cmd));
    }
  }, []);

  useEffect(() => {
    if (autoConnect) connect();
    return () => disconnect();
  }, [autoConnect, connect, disconnect]);

  return { events, connected, subscriberCount, connect, disconnect, clearEvents, sendCommand };
}
