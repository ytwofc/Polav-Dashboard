import { allowedPermMask, cfg } from "./config.js";
import { col, COL } from "./db.js";
import * as discord from "./discord.js";
import { bad, forbidden, notFound, unauthorized } from "./http.js";
import { safeEqual } from "./crypto.js";
import { clearSessionCookie, readSession, sessionCookie } from "./session.js";

/* Autenticação e AUTORIZAÇÃO no backend. Nada aqui confia no que o front-end envia:
   as permissões do usuário são consultadas no Discord a cada requisição (com cache curto). */
const limites = new Map();
function limitar(chave, max = 120, janela = 60_000) {
  const agora = Date.now();
  const b = limites.get(chave) ?? { n: 0, ate: agora + janela };
  if (agora > b.ate) { b.n = 0; b.ate = agora + janela; }
  b.n++; limites.set(chave, b);
  if (limites.size > 2000) for (const [k, v] of limites) if (agora > v.ate) limites.delete(k);
  if (b.n > max) throw Object.assign(forbidden("Muitas requisições. Aguarde um instante."), { status: 429 });
}
export const rateLimitIp = (ip, max = 30) => limitar(`ip:${ip}`, max);

export async function requireSession(ctx) {
  let s = readSession(ctx.req);
  if (!s) throw unauthorized();

  // renova o token do Discord perto de expirar
  if (s.exp && s.exp - Date.now() < 5 * 60_000) {
    try {
      const t = await discord.refreshToken(s.rt);
      s = { ...s, at: t.access_token, rt: t.refresh_token ?? s.rt, exp: Date.now() + t.expires_in * 1000 };
      ctx.cookies.push(sessionCookie(s));
    } catch {
      ctx.cookies.push(clearSessionCookie());
      throw unauthorized("Sua sessão expirou. Entre novamente.");
    }
  }

  if (!["GET", "HEAD"].includes(ctx.req.method)) {
    const token = ctx.req.headers["x-csrf-token"];
    if (!token || !safeEqual(token, s.csrf)) throw forbidden("Token de segurança inválido. Recarregue a página.");
  }

  limitar(`u:${s.uid}`);
  ctx.session = s;
  ctx.user = { id: s.uid, name: s.name, avatar: s.avatar };
  return s;
}

export const userGuilds = (ctx) => discord.cached(`ug:${ctx.session.uid}`, 45_000, () => discord.getUserGuilds(ctx.session.at));

const temPermissao = (g) => g.owner || (BigInt(g.permissions ?? 0) & allowedPermMask()) !== 0n;

async function dashboardRoles(guildId) {
  const doc = await (await col(COL.guilds)).findOne({ _id: guildId });
  return doc?.general?.dashboardRoleIds ?? [];
}

/** Garante que o usuário pode administrar ESTE servidor. nivel: "admin" (dono/permissão) | "staff" (cargo liberado). */
export async function requireGuild(ctx, guildId, { need = "staff" } = {}) {
  if (!/^\d{17,20}$/.test(String(guildId))) throw bad("ID de servidor inválido.");
  await requireSession(ctx);

  let guilds;
  try { guilds = await userGuilds(ctx); }
  catch (e) {
    if (e.status === 401) { ctx.cookies.push(clearSessionCookie()); throw unauthorized("Sua sessão do Discord expirou. Entre novamente."); }
    throw e;
  }
  const g = guilds.find((x) => x.id === guildId);
  if (!g) throw forbidden("Você não está neste servidor.");

  let nivel = temPermissao(g) ? "admin" : null;
  if (!nivel) {
    const permitidos = await dashboardRoles(guildId);
    if (permitidos.length) {
      const membro = await discord.getMember(guildId, ctx.session.uid).catch(() => null);
      if (membro?.roles?.some((r) => permitidos.includes(r))) nivel = "staff";
    }
  }
  if (!nivel) throw forbidden("Você precisa ser administrador deste servidor (ou ter um cargo liberado) para usar o painel.");
  if (need === "admin" && nivel !== "admin") throw forbidden("Apenas administradores podem fazer isso.");

  // o Polav precisa estar no servidor
  const guild = await discord.getGuild(guildId).catch((e) => { if (e.status === 404 || e.status === 403) return null; throw e; });
  if (!guild) throw notFound("O Polav ainda não está neste servidor. Adicione-o primeiro.");

  ctx.guild = { id: guildId, level: nivel, data: guild };
  return ctx.guild;
}

export { dashboardRoles };
