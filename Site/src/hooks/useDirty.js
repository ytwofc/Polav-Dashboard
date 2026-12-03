import { useEffect } from "react";
// Avisa antes de sair da página com alterações não salvas.
export function useDirtyGuard(sujo) {
  useEffect(() => {
    if (!sujo) return;
    const f = (e) => { e.preventDefault(); e.returnValue = ""; };
    addEventListener("beforeunload", f);
    return () => removeEventListener("beforeunload", f);
  }, [sujo]);
}
