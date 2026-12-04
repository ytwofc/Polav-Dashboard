import { cfg } from "../lib/config.js";
import { randomToken, safeEqual } from "../lib/crypto.js";
import * as discord from "../lib/discord.js";
import { bad } from "../lib/http.js";
import { rateLimitIp, requireSession } from "../lib/guard.js";
import { clearSessionCookie, clearStateCookie, readSession, readState, sessionCookie, stateCookie } from "../lib/session.js";

// só caminhos internos (evita open redirect)
const nextSeguro = (n) => (typeof n === "string" && /^\/[A-Za-z0-9\-_/]*$/.test(n) && !n.startsWith("//") ? n : "/dashboard");

export const authRoutes = [
  ["GET", "/auth/login", async (ctx) => {
    rateLimitIp(ctx.ip);
    const state = randomToken(18);
    ctx.cookies.push(stateCookie({ state, next: nextSeguro(ctx.query.next) }));
    return ctx.redirect(discord.authorizeUrl(state));
  }],
["GET", "/auth/teste", async (ctx) => {
  return ctx.json(200, {
    ok: true,
    rota: "authRoutes funcionando"
  });
}],
  ["GET", "/auth/callback", async (ctx) => {
    rateLimitIp(ctx.ip);
    const salvo = readState(ctx.req);
    ctx.cookies.push(clearStateCookie());
    const { code, state, error } = ctx.query;
    if (error) return ctx.redirect("/?erro=login_cancelado");
    if (!code || !state || !salvo || !safeEqual(state, salvo.state)) return ctx.redirect("/?erro=estado_invalido");

    try {
      const t = await discord.exchangeCode(code);
      const u = await discord.getUser(t.access_token);
      ctx.cookies.push(sessionCookie({
        uid: u.id, name: u.global_name || u.username, avatar: discord.avatarUrl(u),
        at: t.access_token, rt: t.refresh_token, exp: Date.now() + t.expires_in * 1000,
      }));
      return ctx.redirect(nextSeguro(salvo.next));
    } catch (e) {
      console.error("[auth] callback:", e.message);
      return ctx.redirect("/?erro=login_falhou");
    }
  }],

  ["POST", "/auth/logout", async (ctx) => {
    const s = readSession(ctx.req);
    if (s) await requireSession(ctx); // valida CSRF
    ctx.cookies.push(clearSessionCookie());
    return ctx.json(200, { ok: true });
  }],

  ["GET", "/me", async (ctx) => {
    const s = readSession(ctx.req);
    if (!s) return ctx.json(200, { authenticated: false });
    try {
      await requireSession(ctx);
      return ctx.json(200, { authenticated: true, user: ctx.user, csrf: ctx.session.csrf });
    } catch {
      return ctx.json(200, { authenticated: false });
    }
  }],
];
