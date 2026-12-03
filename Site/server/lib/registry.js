import { col, COL } from "./db.js";
import { cached } from "./discord.js";

// O catálogo é PUBLICADO PELO BOT no banco: o site só mostra o que o bot realmente tem.
export async function getRegistry() {
  return cached("registry", 15_000, async () => (await (await col(COL.registry)).findOne({ _id: "registry" }))?.data ?? null);
}
export const findMessageDef = (reg, key) => reg?.messages?.find((m) => m.key === key) ?? null;
export const findSystem = (reg, id) => reg?.systems?.find((s) => s.id === id) ?? null;
