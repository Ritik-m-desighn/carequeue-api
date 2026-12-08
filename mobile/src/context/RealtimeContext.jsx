import {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { getAuthToken } from "../services/api";

const RealtimeContext = createContext({ socket: null, state: "disconnected" });
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  "http://YOUR_COMPUTER_LAN_IP:5000/api";
const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || API_BASE_URL.replace(/\/api\/?$/, "");

let snapshot = { socket: null, state: "disconnected" };
const listeners = new Set();

function publish(nextSnapshot) {
  snapshot = nextSnapshot;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const { socket, state } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot,
  );
  useEffect(() => {
    const token = getAuthToken();
    if (!user?._id || !token) return undefined;

    const client = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: true,
    });
    publish({ socket: client, state: "connecting" });
    const onConnect = () => publish({ socket: client, state: "connected" });
    const onDisconnect = () =>
      publish({ socket: client, state: "reconnecting" });
    const onError = () => publish({ socket: client, state: "error" });
    client.on("connect", onConnect);
    client.on("disconnect", onDisconnect);
    client.on("connect_error", onError);
    return () => {
      client.removeAllListeners();
      client.disconnect();
      if (snapshot.socket === client) {
        publish({ socket: null, state: "disconnected" });
      }
    };
  }, [user?._id]);
  return (
    <RealtimeContext.Provider value={{ socket, state }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
