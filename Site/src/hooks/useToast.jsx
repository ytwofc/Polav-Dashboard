import { createContext, useCallback, useContext, useState } from "react";
import { LuCheck, LuCircleAlert } from "react-icons/lu";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [lista, setLista] = useState([]);
  const toast = useCallback((texto, tipo = "ok") => {
    const id = Math.random();
    setLista((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => setLista((l) => l.filter((t) => t.id !== id)), tipo === "bad" ? 6500 : 3500);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {lista.map((t) => (
          <div key={t.id} className={`toast ${t.tipo}`}>
            {t.tipo === "ok" ? <LuCheck color="var(--ok)" size={20} /> : <LuCircleAlert color="var(--danger)" size={20} />}
            <div>{t.texto}</div>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
