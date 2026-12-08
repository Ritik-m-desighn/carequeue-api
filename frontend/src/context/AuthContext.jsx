import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("carequeue_token");
    if (!token) {
      setLoading(false);
      return;
    }

    authService
      .me()
      .then((currentUser) => {
        setUser(currentUser);
        localStorage.setItem("carequeue_user", JSON.stringify(currentUser));
      })
      .catch(() => {
        localStorage.removeItem("carequeue_token");
        localStorage.removeItem("carequeue_user");
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const result = await authService.login({ email: email.trim().toLowerCase(), password });
    const authenticatedUser = {
      ...result.user,
      _id: result.user._id || result.user.id,
    };
    localStorage.setItem("carequeue_token", result.token);
    localStorage.setItem("carequeue_user", JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      updateUser(updatedFields) {
        const updatedUser = { ...user, ...updatedFields };
        localStorage.setItem("carequeue_user", JSON.stringify(updatedUser));
        setUser(updatedUser);
      },
      async register(name, email, password) {
        await authService.register({ name: name.trim(), email: email.trim().toLowerCase(), password });
        return login(email, password);
      },
      logout() {
        localStorage.removeItem("carequeue_token");
        localStorage.removeItem("carequeue_user");
        setUser(null);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
