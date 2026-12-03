import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setCsrf } from "../lib/api.js";

const Ctx = createContext({ user: null, loading: true });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [estado, setEstado] = useState({ user: null, loading: true });
  const carregar = useCallback(async () => {
    try {
      const r = await api("/me");
      setCsrf(r.csrf ?? null);
      setEstado({ user: r.authenticated ? r.user : null, loading: false });
    } catch { setEstado({ user: null, loading: false }); }
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  const logout = useCallback(async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch { /* já saiu */ }
    setCsrf(null); setEstado({ user: null, loading: false }); location.href = "/";
  }, []);

  return <Ctx.Provider value={{ ...estado, reload: carregar, logout }}>{children}</Ctx.Provider>;
}

export const loginUrl = (next = "/dashboard") => `/api/auth/login?next=${encodeURIComponent(next)}`;
