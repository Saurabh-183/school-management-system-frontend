'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { getStoredToken } from '@/lib/api';
import type { AppNotification, NotificationsResponse } from '@/lib/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export function useRealtimeNotifications(
  userId?: string | null,
  onNewNotification?: (notification: AppNotification) => void
) {
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    if (!userId || !token) {
      Promise.resolve().then(() => setIsConnected(false));
      return;
    }

    let socket: Socket | null = null;
    try {
      socket = io(API_BASE_URL, {
        path: '/socket.io',
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
      });

      socket.on('connect', () => setIsConnected(true));
      socket.on('disconnect', () => setIsConnected(false));
      socket.on('connect_error', () => setIsConnected(false));

      socket.on('notification:new', (incoming: AppNotification) => {
        queryClient.setQueryData<NotificationsResponse>(
          ['notifications', userId],
          (prev) => {
            if (!prev) {
              return { notifications: [incoming], unreadCount: incoming.isRead ? 0 : 1 };
            }
            const exists = prev.notifications.some((n) => n._id === incoming._id);
            if (exists) return prev;
            return {
              notifications: [incoming, ...prev.notifications],
              unreadCount: prev.unreadCount + (incoming.isRead ? 0 : 1),
            };
          }
        );
        onNewNotification?.(incoming);
      });
    } catch {
      Promise.resolve().then(() => setIsConnected(false));
    }

    return () => {
      socket?.disconnect();
    };
  }, [onNewNotification, queryClient, userId]);

  return { isSocketConnected: isConnected };
}
