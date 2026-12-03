import handler from "../server/handler.js";
import { setDb } from "../server/lib/db.js";
import { createMemoryDb } from "../server/lib/memdb.js";
import { clearCache, setFetch } from "../server/lib/discord.js";
import fs from "node:fs";

export const REGISTRY = JSON.parse(fs.readFileSync(new URL("./fixtures/registry.json", import.meta.url), "utf8"));
export const G_ADMIN = "111111111111111111", G_OUTRO = "222222222222222222", G_STAFF = "333333333333333333", G_SEMBOT = "444444444444444444", G_LOJA = "555555555555555555";
export const USER = "999999999999999999";

export function setupEnv() {
  Object.assign(process.env, {
    SITE_URL: "https://polav.test", DISCORD_CLIENT_ID: "123", DISCORD_CLIENT_SECRET: "segredo-do-cliente", DISCORD_BOT_TOKEN: "TOKEN-DO-BOT-NUNCA-VAZA",
    SESSION_SECRET: "x".repeat(40), DASH_MEMORY_DB: "1", SHOP_GUILD_ID: G_LOJA, DISCORD_API_BASE: "https://discord.test/api/v10",
  });
}

export async function novoMundo({ userGuilds, roles = {}, memberRoles = {} } = {}) {
  setupEnv(); clearCache();
  const db = createMemoryDb(); setDb(db);
  await db.collection("dash_registry").insertOne({ _id: "registry", hash: "x", data: REGISTRY });
  await db.collection("dash_bot").insertOne({ _id: "bot", lastSeen: new Date(), ping: 42, version: "t", user: { id: "1" },
    guilds: [G_ADMIN, G_OUTRO, G_STAFF, G_LOJA].map((id) => ({ id, name: "S" + id.slice(0, 3), memberCount: 10 })),
    commands: [{ name: "ajuda", type: "prefix", description: "Ajuda", aliases: ["help"], category: "Geral", ownerOnly: false }, { name: "ban", type: "prefix", description: "Ban", aliases: [], category: "Moderação" }] });
  const chamadas = [];
  const canais = (g) => [{ id: g + "1", name: "geral", type: 0, position: 1 }, { id: g + "2", name: "Tickets", type: 4, position: 2 }, { id: g + "3", name: "voz", type: 2 }];
  const cargos = (g) => [{ id: g, name: "@everyone", position: 0 }, { id: g + "8", name: "Equipe", position: 5, color: 1 }];
  setFetch(async (url, opts = {}) => {
    const u = new URL(url); const p = u.pathname.replace("/api/v10", ""); chamadas.push({ p, auth: opts.headers?.Authorization, method: opts.method ?? "GET" });
    const r = (b, s = 200) => ({ status: s, ok: s < 300, json: async () => b });
    if (p === "/oauth2/token") return r({ access_token: "AT", refresh_token: "RT", expires_in: 604800 });
    if (p === "/users/@me") return r({ id: USER, username: "ana", global_name: "Ana", avatar: "abc" });
    if (p === "/users/@me/guilds") return r(userGuilds ?? [
      { id: G_ADMIN, name: "Meu Servidor", owner: false, permissions: "8" }, { id: G_OUTRO, name: "Sem perm", owner: false, permissions: "2048" },
      { id: G_STAFF, name: "Staff", owner: false, permissions: "2048" }, { id: G_SEMBOT, name: "Sem bot", owner: true, permissions: "8" }, { id: G_LOJA, name: "Loja", owner: true, permissions: "8" }]);
    let m;
    if ((m = p.match(/^\/guilds\/(\d+)$/))) return [G_SEMBOT].includes(m[1]) ? r({ message: "Unknown Guild" }, 404) : r({ id: m[1], name: "G" + m[1].slice(0, 3), icon: null, approximate_member_count: 99 });
    if ((m = p.match(/^\/guilds\/(\d+)\/channels$/))) return r(canais(m[1]));
    if ((m = p.match(/^\/guilds\/(\d+)\/roles$/))) return r(roles[m[1]] ?? cargos(m[1]));
    if ((m = p.match(/^\/guilds\/(\d+)\/members\/(\d+)$/))) return r({ roles: memberRoles[m[1]] ?? [] });
    return r({ message: "?" }, 404);
  });
  return { db, chamadas };
}

// Faz uma requisição direto no handler (sem rede)
export async function chamar(metodo, caminho, { body, cookie = "", csrf, origin } = {}) {
  const req = { method: metodo, url: caminho, headers: { cookie, ...(csrf ? { "x-csrf-token": csrf } : {}), ...(origin ? { origin } : {}) }, body, socket: { remoteAddress: "1.2.3.4" } };
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
  await handler(req, res);
  let json = null; try { json = JSON.parse(res.body); } catch {}
  const set = [].concat(res.headers["Set-Cookie"] ?? []);
  return { status: res.statusCode, json, headers: res.headers, cookies: set, raw: res.body };
}

export async function login() {
  const l = await chamar("GET", "/api/auth/login?next=/dashboard");
  const state = new URL(l.headers.Location).searchParams.get("state");
  const stateCookie = l.cookies[0].split(";")[0];
  const cb = await chamar("GET", `/api/auth/callback?code=abc&state=${state}`, { cookie: stateCookie });
  const sessao = cb.cookies.find((c) => c.startsWith("polav_session=") && !c.includes("Max-Age=0")).split(";")[0];
  const me = await chamar("GET", "/api/me", { cookie: sessao });
  return { cookie: sessao, csrf: me.json.csrf, login: l, cb, me };
}
