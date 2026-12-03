import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/* Roteador mínimo baseado na History API (sem dependências). */
const Ctx = createContext({ path: "/", navigate: () => {} });

export function Router({ children }) {
  const [path, setPath] = useState(() => location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  const navigate = useCallback((to, { replace = false } = {}) => {
    if (to === location.pathname + location.search) return;
    history[replace ? "replaceState" : "pushState"](null, "", to);
    setPath(new URL(to, location.origin).pathname);
    scrollTo(0, 0);
  }, []);
  const v = useMemo(() => ({ path, navigate }), [path, navigate]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export const usePath = () => useContext(Ctx).path;
export const useNavigate = () => useContext(Ctx).navigate;

export function Link({ to, children, onClick, ...rest }) {
  const { navigate } = useContext(Ctx);
  return (
    <a href={to} {...rest} onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || /^(https?:|\/api\/)/.test(to)) return;
      e.preventDefault(); navigate(to);
    }}>{children}</a>
  );
}

export function match(padrao, caminho) {
  const a = padrao.split("/").filter(Boolean), b = caminho.split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

export function Routes({ routes, fallback }) {
  const path = usePath();
  for (const [padrao, render] of routes) {
    const p = match(padrao, path);
    if (p) return render(p);
  }
  return fallback ?? null;
}
