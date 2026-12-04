import { cfg } from "./config.js";
import { HttpError } from "./http.js";

/* Cliente do Discord (OAuth2 + REST). O token do BOT só existe aqui, no servidor. */
let fetchImpl = (...a) => globalThis.fetch(...a);
export const setFetch = (f) => (fetchImpl = f); // usado nos testes

const cache = new Map();
export async function cached(chave, ttlMs, fn) {
  const hit = cache.get(chave);
  if (hit && hit.exp > Date.now()) return hit.valor;
  const valor = await fn();
  cache.set(chave, { valor, exp: Date.now() + ttlMs });
  if (cache.size > 500) for (const [k, v] of cache) if (v.exp < Date.now()) cache.delete(k);
  return valor;
}
export const clearCache = (prefixo = "") => { for (const k of cache.keys()) if (k.startsWith(prefixo)) cache.delete(k); };

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function req(caminho, { method = "GET", auth, body, form, tentativa = 0 } = {}) {
  const c = cfg();
  const headers = { ...(auth ? { Authorization: auth } : {}), "User-Agent": "PolavDashboard (polav.app, 1.0)" };
  let corpo;
  if (form) { headers["Content-Type"] = "application/x-www-form-urlencoded"; corpo = new URLSearchParams(form).toString(); }
  else if (body) { headers["Content-Type"] = "application/json"; corpo = JSON.stringify(body); }

  const res = await fetchImpl(`${c.discordApi}${caminho}`, { method, headers, body: corpo });

  // respeita o limite de requisições do Discord (1 nova tentativa)
  if (res.status === 429 && tentativa < 1) {
    const info = await res.json().catch(() => ({}));
    await espera(Math.min(Number(info.retry_after ?? 1) * 1000, 3000));
    return req(caminho, { method, auth, body, form, tentativa: tentativa + 1 });
  }
  if (res.status === 204) return null;
  const dados = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && String(auth ?? "").startsWith("Bot ")) {
      const e = new HttpError(502, "O Discord recusou o DISCORD_BOT_TOKEN configurado na Vercel (token inválido, resetado ou de outro bot). Gere/copie o token na aba “Bot” do Developer Portal, atualize a variável e faça um novo deploy. Abra /api/health para diagnosticar.");
      e.discordCode = "BOT_TOKEN_INVALID";
      throw e;
    }
    const e = new HttpError(res.status === 401 || res.status === 403 || res.status === 404 ? res.status : 502, dados.message || `Discord respondeu ${res.status}`);
    e.discordCode = dados.code;
    throw e;
  }
  return dados;
}

const bot = () => `Bot ${cfg().botToken}`;
const user = (t) => `Bearer ${t}`;

export const exchangeCode = (code) => {
  const c = cfg();
  return req("/oauth2/token", { method: "POST", form: { client_id: c.clientId, client_secret: c.clientSecret, grant_type: "authorization_code", code, redirect_uri: c.redirectUri } });
};
export const refreshToken = (rt) => {
  const c = cfg();
  return req("/oauth2/token", { method: "POST", form: { client_id: c.clientId, client_secret: c.clientSecret, grant_type: "refresh_token", refresh_token: rt } });
};

export const getBotUser = () => req("/users/@me", { auth: bot() });
export const getUser = (at) => req("/users/@me", { auth: user(at) });
export const getUserGuilds = (at) => req("/users/@me/guilds", { auth: user(at) });

// Bot (token nunca sai do servidor)
export const getGuild = (id) => cached(`g:${id}`, 60_000, () => req(`/guilds/${id}?with_counts=true`, { auth: bot() }));
export const getChannels = (id) => cached(`ch:${id}`, 30_000, () => req(`/guilds/${id}/channels`, { auth: bot() }));
export const getRoles = (id) => cached(`ro:${id}`, 30_000, () => req(`/guilds/${id}/roles`, { auth: bot() }));
export const getMember = (gid, uid) => cached(`m:${gid}:${uid}`, 20_000, () => req(`/guilds/${gid}/members/${uid}`, { auth: bot() }));

export function inviteUrl(guildId) {
  const c = cfg();
  const q = new URLSearchParams({ client_id: c.clientId, scope: "bot applications.commands", permissions: c.invitePerms });
  if (guildId) { q.set("guild_id", guildId); q.set("disable_guild_select", "true"); }
  return `https://discord.com/oauth2/authorize?${q}`;
}

export function authorizeUrl(state) {
  const c = cfg();
  const q = new URLSearchParams({ client_id: c.clientId, redirect_uri: c.redirectUri, response_type: "code", scope: "identify guilds", state, prompt: "none" });
  return `https://discord.com/oauth2/authorize?${q}`;
}

export const avatarUrl = (u) => (u.avatar ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith("a_") ? "gif" : "png"}?size=128` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`);
export const iconUrl = (g) => (g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${g.icon.startsWith("a_") ? "gif" : "png"}?size=128` : null);
