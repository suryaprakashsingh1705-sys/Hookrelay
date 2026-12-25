import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function useSocket(handlers: {
  onEventReceived?: (payload: unknown) => void;
  onEventUpdated?: (payload: unknown) => void;
  onNotification?: (payload: unknown) => void;
}) {
  const { user, activeWorkspace } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!user) return;
    const token = localStorage.getItem('hookrelay_token');
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('event:received', (data) => {
      handlersRef.current.onEventReceived?.(data);
    });

    socket.on('event:updated', (data) => {
      handlersRef.current.onEventUpdated?.(data);
    });

    socket.on('notification:new', (data) => {
      handlersRef.current.onNotification?.(data);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  useEffect(() => {
    if (socketRef.current && activeWorkspace) {
      socketRef.current.emit('join:workspace', activeWorkspace.id);
    }
  }, [activeWorkspace]);
}
