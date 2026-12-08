import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext.jsx";

const RealtimeContext = createContext({ socket: null, connectionState: "disconnected" });

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connectionState, setConnectionState] = useState("disconnected");

  useEffect(() => {
    const token = localStorage.getItem("carequeue_token");
    if (!user?._id || !token) {
      setSocket(null);
      setConnectionState("disconnected");
      return undefined;
    }

    const apiUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
    const socketUrl = import.meta.env.VITE_SOCKET_URL || apiUrl.replace(/\/api\/?$/, "");
    const client = io(socketUrl, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
    });

    setSocket(client);
    setConnectionState("connecting");
    client.on("connect", () => setConnectionState("connected"));
    client.on("disconnect", () => setConnectionState("reconnecting"));
    client.on("connect_error", () => setConnectionState("reconnecting"));

    return () => {
      client.removeAllListeners();
      client.disconnect();
      setSocket(null);
      setConnectionState("disconnected");
    };
  }, [user?._id]);

  const value = useMemo(() => ({ socket, connectionState }), [socket, connectionState]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
