// Atualizações imutáveis por caminho ("embeds.0.title"), usadas pelos editores.
export function setIn(obj, caminho, valor) {
  const p = Array.isArray(caminho) ? caminho : String(caminho).split(".");
  const clone = Array.isArray(obj) ? [...obj] : { ...obj };
  if (p.length === 1) { clone[p[0]] = valor; return clone; }
  clone[p[0]] = setIn(obj?.[p[0]] ?? (/^\d+$/.test(p[1]) ? [] : {}), p.slice(1), valor);
  return clone;
}
export const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c; };
export const removeAt = (arr, i) => arr.filter((_, k) => k !== i);
