import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authApi } from "../services/carequeue";
import { restoreAuthToken, setAuthToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await restoreAuthToken();
        if (token) {
          const currentUser = await authApi.me();
          if (active)
            setUser({ ...currentUser, _id: currentUser._id || currentUser.id });
        }
      } catch {
        await setAuthToken(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const acceptLogin = useCallback(async (result) => {
    await setAuthToken(result.token);
    const signedIn = {
      ...result.user,
      _id: result.user?._id || result.user?.id,
    };
    setUser(signedIn);
    return signedIn;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      async login(email, password) {
        return acceptLogin(
          await authApi.login(email.trim().toLowerCase(), password),
        );
      },
      async register(name, email, password) {
        await authApi.register(
          name.trim(),
          email.trim().toLowerCase(),
          password,
        );
        return acceptLogin(
          await authApi.login(email.trim().toLowerCase(), password),
        );
      },
      async logout() {
        await setAuthToken(null);
        setUser(null);
      },
    }),
    [user, loading, acceptLogin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
