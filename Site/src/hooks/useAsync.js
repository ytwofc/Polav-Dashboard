import { useCallback, useEffect, useRef, useState } from "react";

// Carrega dados assíncronos com estado de loading/erro e recarregar.
export function useAsync(fn, deps = []) {
  const [estado, setEstado] = useState({ data: null, error: null, loading: true });
  const vivo = useRef(true);
  const executar = useCallback(async () => {
    setEstado((s) => ({ ...s, loading: true, error: null }));
    try { const data = await fn(); if (vivo.current) setEstado({ data, error: null, loading: false }); return data; }
    catch (error) { if (vivo.current) setEstado((s) => ({ data: s.data, error, loading: false })); }
  }, deps); // eslint-disable-line
  useEffect(() => { vivo.current = true; executar(); return () => { vivo.current = false; }; }, [executar]);
  return { ...estado, reload: executar, setData: (data) => setEstado((s) => ({ ...s, data })) };
}
