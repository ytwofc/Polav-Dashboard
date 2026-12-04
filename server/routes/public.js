import { cfg } from "../lib/config.js";
import { col, COL, getDb } from "../lib/db.js";
import * as discord from "../lib/discord.js";

export const publicRoutes = [
  // Diagnóstico de configuração (só mostra OK/erro, nunca valores secretos)
  ["GET", "/health", async (ctx) => {
    const c = cfg(); const checks = [];
    const add = (nome, ok, detalhe = "") => checks.push({ name: nome, ok, detail: detalhe });
    for (const [nome, valor] of [["DISCORD_CLIENT_ID", c.clientId], ["DISCORD_CLIENT_SECRET", c.clientSecret], ["DISCORD_BOT_TOKEN", c.botToken], ["SESSION_SECRET", c.sessionSecret.length >= 32 ? "ok" : ""], ["MONGO_URI", c.mongoUri || process.env.DASH_MEMORY_DB], ["SHOP_GUILD_ID", c.shopGuildId]]) add(nome, !!valor, valor ? "definida" : "FALTANDO");
    add("SITE_URL", /^https?:\/\//.test(c.baseUrl), c.baseUrl);
    add("Redirect do OAuth (cadastre no Discord → OAuth2 → Redirects)", true, c.redirectUri);
    try {
      const bot = await discord.getBotUser();
      add("Token do bot aceito pelo Discord", true, `bot: ${bot.username}`);
      add("DISCORD_CLIENT_ID é o do mesmo bot do token", bot.id === c.clientId, bot.id === c.clientId ? "confere" : `o token é do app ${bot.id}, mas DISCORD_CLIENT_ID=${c.clientId || "vazio"}`);
    } catch (e) { add("Token do bot aceito pelo Discord", false, e.message); }
    try { await (await col(COL.bot)).findOne({ _id: "bot" }); add("Conexão com o MongoDB", true); } catch (e) { add("Conexão com o MongoDB", false, e.message); }
    try { const b = await (await col(COL.bot)).findOne({ _id: "bot" }); add("Bot publicou o catálogo (integração do bot ativa)", !!b, b ? `visto em ${new Date(b.lastSeen).toISOString()}` : "o bot ainda não escreveu no banco: instale a integração e reinicie o bot"); } catch { /* já reportado */ }
    return ctx.json(200, { ok: checks.every((x) => x.ok), checks });
  }],
  // dados públicos da landing page (sem informação sensível)
  ["GET", "/stats", async (ctx) => {
    const b = await (await col(COL.bot)).findOne({ _id: "bot" });
    const online = !!b?.lastSeen && Date.now() - new Date(b.lastSeen).getTime() < 120_000;
    return ctx.json(200, { online, guilds: b?.guilds?.length ?? 0, commands: b?.commands?.length ?? 0 });
  }],
  ["GET", "/invite", async (ctx) => ctx.json(200, { url: discord.inviteUrl(ctx.query.guild && /^\d{17,20}$/.test(ctx.query.guild) ? ctx.query.guild : undefined) })],
];
