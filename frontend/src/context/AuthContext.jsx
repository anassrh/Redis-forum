import React from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { loginApi, logoutApi, meApi, registerApi } from "../api/authApi";

const AuthContext = createContext(null);
const TOKEN_STORAGE_KEY = "redisforum_token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [notificationsVersion, setNotificationsVersion] = useState(0);

  const clearAuthState = () => {
    setToken("");
    setUser(null);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  };

  const onLogin = async (email, password) => {
    setError("");
    try {
      const result = await loginApi({ email, password });
      setToken(result.token);
      localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
      setUser(result.user);
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const onRegister = async (username, email, password) => {
    setError("");
    try {
      await registerApi({ username, email, password });
      return await onLogin(email, password);
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const onLogout = async () => {
    if (token) {
      try {
        await logoutApi(token);
      } catch {
        // Ignore backend logout failures and clear local state anyway.
      }
    }
    clearAuthState();
  };

  const refreshMe = async (explicitToken) => {
    try {
      const currentToken = explicitToken || token;
      if (!currentToken) return null;
      const me = await meApi(currentToken);
      setUser(me);
      return me;
    } catch {
      return null;
    }
  };

  const refreshNotificationsStream = () => {
    setNotificationsVersion((prev) => prev + 1);
  };

  useEffect(() => {
    if (!token) return;
    refreshMe(token).then((me) => {
      if (!me) clearAuthState();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onAuthExpired = () => {
      clearAuthState();
      setError("Session expired. Please sign in again.");
    };
    window.addEventListener("redisforum:auth-expired", onAuthExpired);
    return () => window.removeEventListener("redisforum:auth-expired", onAuthExpired);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      error,
      setError,
      isAuthenticated: Boolean(token),
      login: onLogin,
      register: onRegister,
      logout: onLogout,
      refreshMe,
      notificationsVersion,
      refreshNotificationsStream,
    }),
    [token, user, error, notificationsVersion]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
