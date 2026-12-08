import { useCallback, useEffect, useState } from "react";
import { Bell, Check, CheckCheck, RefreshCw, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { notificationService } from "../services/notificationService.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import "./notification-center.css";
import "./notification-connection.css";

function createdLabel(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function NotificationInbox({ userId, socket, connectionState }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await notificationService.getMine();
      setNotifications(result.notifications);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, userId]);

  useEffect(() => {
    if (!socket) return undefined;

    const onCreated = (notification) => {
      setNotifications((items) => [notification, ...items.filter((item) => item._id !== notification._id)]);
    };
    const onUpdated = (notification) => {
      setNotifications((items) => items.map((item) => item._id === notification._id ? notification : item));
    };
    const onReadAll = () => setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));

    socket.on("notificationCreated", onCreated);
    socket.on("notificationUpdated", onUpdated);
    socket.on("notificationsReadAll", onReadAll);
    socket.on("connect", loadNotifications);
    return () => {
      socket.off("notificationCreated", onCreated);
      socket.off("notificationUpdated", onUpdated);
      socket.off("notificationsReadAll", onReadAll);
      socket.off("connect", loadNotifications);
    };
  }, [socket, loadNotifications]);

  async function markRead(notification) {
    if (notification.isRead || busyId) return;
    setBusyId(notification._id);
    try {
      const updated = await notificationService.markRead(notification._id);
      setNotifications((items) => items.map((item) => item._id === updated._id ? updated : item));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update this notification.");
    } finally {
      setBusyId("");
    }
  }

  async function markAllRead() {
    if (!unreadCount || busyId) return;
    setBusyId("all");
    try {
      await notificationService.markAllRead();
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not update notifications.");
    } finally {
      setBusyId("");
    }
  }

  return <div className="notification-center">
    <button
      className="notification-trigger"
      type="button"
      aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
      aria-expanded={open}
      onClick={() => {
        const nextOpen = !open;
        setOpen(nextOpen);
        if (nextOpen) loadNotifications();
      }}
    >
      <Bell size={19} />
      {unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}
    </button>
    {open && <section className="notification-panel" role="dialog" aria-label="Notifications">
      <header className="notification-panel-header">
        <div><span className="eyebrow">INBOX</span><h2>Notifications</h2><small className={`notification-connection ${connectionState}`}>{connectionState === "connected" ? "Live updates on" : "Reconnecting to live updates…"}</small></div>
        <div className="notification-header-actions">
          <button type="button" onClick={loadNotifications} disabled={loading} aria-label="Refresh notifications" title="Refresh">
            <RefreshCw size={15} className={loading ? "notification-spin" : ""} />
          </button>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close notifications"><X size={17} /></button>
        </div>
      </header>
      {unreadCount > 0 && <button className="notification-mark-all" type="button" onClick={markAllRead} disabled={busyId === "all"}>
        <CheckCheck size={14} /> Mark all as read
      </button>}
      {error && <p className="notification-error" role="alert">{error}</p>}
      <div className="notification-list" aria-live="polite">
        {loading && notifications.length === 0 ? <p className="notification-empty">Loading notifications…</p> : notifications.length === 0 ? <p className="notification-empty">You’re all caught up.</p> : notifications.map((item) => <button
          type="button"
          className={`notification-item ${item.isRead ? "is-read" : "is-unread"}`}
          key={item._id}
          onClick={() => markRead(item)}
          disabled={busyId === item._id}
        >
          <span className="notification-unread-dot" aria-hidden="true">{!item.isRead && <i />}</span>
          <span className="notification-item-copy">
            <strong>{item.title}</strong>
            <span>{item.message}</span>
            <small>{createdLabel(item.createdAt)}</small>
          </span>
          {!item.isRead && <Check size={15} className="notification-read-icon" aria-label="Mark as read" />}
        </button>)}
      </div>
    </section>}
  </div>;
}

export default function NotificationCenter() {
  const { user } = useAuth();
  const { socket, connectionState } = useRealtime();
  if (!user?._id) return null;
  return <NotificationInbox key={user._id} userId={user._id} socket={socket} connectionState={connectionState} />;
}
