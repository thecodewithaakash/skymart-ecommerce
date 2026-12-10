import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  api,
  refreshAccessToken,
  setApiAccessToken,
} from "../api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessTokenState] = useState(null);
  const [loading, setLoading] = useState(true);

  const setAccessToken = useCallback((token) => {
    setAccessTokenState(token);
    setApiAccessToken(token);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, [setAccessToken]);

  useEffect(() => {
    let active = true;
    const onExpired = clearSession;
    window.addEventListener("skymart:session-expired", onExpired);

    const restoreSession = async () => {
      try {
        const token = await refreshAccessToken();
        if (!active) return;

        setAccessToken(token);
        const { data } = await api.get("/auth/me");
        if (active) setUser(data.data.user);
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };

    restoreSession();
    return () => {
      active = false;
      window.removeEventListener("skymart:session-expired", onExpired);
    };
  }, [clearSession, setAccessToken]);

  const acceptAuthResponse = (data) => {
    setAccessToken(data.accessToken);
    setUser(data.data.user);
    return data.data.user;
  };

  const login = async (credentials) => {
    const { data } = await api.post("/auth/login", credentials);
    return acceptAuthResponse(data);
  };

  const register = async (details) => {
    const { data } = await api.post("/auth/register", details);
    return acceptAuthResponse(data);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, accessToken, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
