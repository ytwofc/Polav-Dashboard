export function ago(data) {
  if (!data) return "—";
  const s = Math.max(0, (Date.now() - new Date(data).getTime()) / 1000);
  if (s < 60) return "agora há pouco";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} dia(s)`;
}
export const brl = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function uptime(ini) {
  if (!ini) return "—";
  const h = Math.floor((Date.now() - new Date(ini).getTime()) / 3600000);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h`;
}
