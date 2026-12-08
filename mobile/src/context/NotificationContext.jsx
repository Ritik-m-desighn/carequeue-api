import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { useRealtime } from "./RealtimeContext";
import { notificationApi } from "../services/carequeue";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const { socket } = useRealtime();
  const [data, setData] = useState({ userId: null, notifications: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const userId = user?._id || null;
  const notifications = useMemo(
    () => (data.userId === userId ? data.notifications : []),
    [data, userId],
  );
  const unreadCount = notifications.reduce(
    (count, notification) => count + (notification.isRead ? 0 : 1),
    0,
  );

  const acceptList = useCallback(
    (result) => {
      setData({
        userId,
        notifications: result.notifications || [],
      });
      setError("");
    },
    [userId],
  );

  const refresh = useCallback(async () => {
    if (!userId) return;
    setError("");
    try {
      acceptList(await notificationApi.list());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [acceptList, userId]);

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    notificationApi
      .list()
      .then((result) => {
        if (active) acceptList(result);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [acceptList, userId]);

  useEffect(() => {
    if (!socket || !userId) return undefined;

    const onCreated = (notification) => {
      setData((current) => {
        const currentNotifications =
          current.userId === userId ? current.notifications : [];
        return {
          userId,
          notifications: [
            notification,
            ...currentNotifications.filter(
              (item) => item._id !== notification._id,
            ),
          ],
        };
      });
    };
    const onUpdated = (notification) => {
      setData((current) => {
        if (current.userId !== userId) return current;
        return {
          ...current,
          notifications: current.notifications.map((item) =>
            item._id === notification._id ? notification : item,
          ),
        };
      });
    };
    const onReadAll = () => {
      setData((current) => {
        if (current.userId !== userId) return current;
        return {
          ...current,
          notifications: current.notifications.map((item) => ({
            ...item,
            isRead: true,
          })),
        };
      });
    };

    socket.on("notificationCreated", onCreated);
    socket.on("notificationUpdated", onUpdated);
    socket.on("notificationsReadAll", onReadAll);
    socket.on("connect", refresh);
    return () => {
      socket.off("notificationCreated", onCreated);
      socket.off("notificationUpdated", onUpdated);
      socket.off("notificationsReadAll", onReadAll);
      socket.off("connect", refresh);
    };
  }, [refresh, socket, userId]);

  const markRead = useCallback(
    async (notificationId) => {
      const result = await notificationApi.markRead(notificationId);
      setData((current) => {
        if (current.userId !== userId) return current;
        return {
          ...current,
          notifications: current.notifications.map((item) =>
            item._id === result.notification._id ? result.notification : item,
          ),
        };
      });
    },
    [userId],
  );

  const markAllRead = useCallback(async () => {
    await notificationApi.markAllRead();
    setData((current) => {
      if (current.userId !== userId) return current;
      return {
        ...current,
        notifications: current.notifications.map((item) => ({
          ...item,
          isRead: true,
        })),
      };
    });
  }, [userId]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      refresh,
      markRead,
      markAllRead,
    }),
    [
      notifications,
      unreadCount,
      loading,
      error,
      refresh,
      markRead,
      markAllRead,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const value = useContext(NotificationContext);
  if (!value)
    throw new Error(
      "useNotifications must be used within NotificationProvider",
    );
  return value;
}
