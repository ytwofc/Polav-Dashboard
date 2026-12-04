// Configuração lida das variáveis de ambiente (nunca vai para o navegador).
// remove espaços e aspas que costumam vir junto ao colar valores no painel da Vercel
const get = (k, d = "") => String(process.env[k] ?? d).trim().replace(/^["']+|["']+$/g, "").trim();

export const PERMS = { ADMINISTRATOR: 0x8n, MANAGE_GUILD: 0x20n, MANAGE_CHANNELS: 0x10n, MANAGE_ROLES: 0x10000000n };

export function cfg() {
  const baseUrl = get("SITE_URL", "http://localhost:3000").replace(/\/+$/, "");
  return {
    baseUrl,
    secure: baseUrl.startsWith("https://"),
    clientId: get("DISCORD_CLIENT_ID"),
    clientSecret: get("DISCORD_CLIENT_SECRET"),
    botToken: get("DISCORD_BOT_TOKEN").replace(/^Bot\s+/i, ""),
    redirectUri: get("DISCORD_REDIRECT_URI", `${baseUrl}/api/auth/callback`),
    sessionSecret: get("SESSION_SECRET"),
    mongoUri: get("MONGO_URI"),
    mongoDb: get("MONGO_DB", ""), // vazio = banco da própria URI
    discordApi: get("DISCORD_API_BASE", "https://discord.com/api/v10"),
    shopGuildId: get("SHOP_GUILD_ID"), // servidor onde a loja/kits funcionam (a loja do bot é de um servidor só)
    // permissões que dão acesso ao painel (além do dono). Padrão: só Administrador.
    allowedPerms: get("DASHBOARD_ALLOWED_PERMS", "ADMINISTRATOR").split(",").map((s) => s.trim()).filter(Boolean),
    invitePerms: get("BOT_INVITE_PERMISSIONS", "8"),
  };
}

export function assertConfig(c = cfg()) {
  const faltando = [];
  if (!c.clientId) faltando.push("DISCORD_CLIENT_ID");
  if (!c.clientSecret) faltando.push("DISCORD_CLIENT_SECRET");
  if (!c.botToken) faltando.push("DISCORD_BOT_TOKEN");
  if (!c.sessionSecret || c.sessionSecret.length < 32) faltando.push("SESSION_SECRET (mín. 32 caracteres)");
  if (!c.mongoUri && !process.env.DASH_MEMORY_DB) faltando.push("MONGO_URI");
  return faltando;
}

export function allowedPermMask(c = cfg()) {
  return c.allowedPerms.reduce((m, nome) => m | (PERMS[nome] ?? 0n), 0n);
}
