// Servidor de desenvolvimento: serve dist/ e a API.
//  • com MONGO_URI/DISCORD_* no ambiente (ou .env.local): usa tudo de verdade
//  • sem isso: modo DEMO (banco em memória + Discord simulado + login de teste em /api/dev/login)
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT ?? 3000);

const envLocal = path.join(raiz, ".env.local");
if (fs.existsSync(envLocal)) for (const l of fs.readFileSync(envLocal, "utf8").split("\n")) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }

const DEMO = !process.env.MONGO_URI || process.argv.includes("--demo");
let handler, sessionCookie;

if (DEMO) {
  const h = await import("../tests/helpers.js");
  const { db } = await h.novoMundo();
  process.env.SITE_URL = `http://localhost:${PORT}`;
  process.env.DISCORD_REDIRECT_URI = `${process.env.SITE_URL}/api/auth/callback`;
  const cmds = JSON.parse(fs.readFileSync(path.join(raiz, "tests/fixtures/commands.json"), "utf8"));
  await db.collection("dash_bot").updateOne({ _id: "bot" }, { $set: { commands: cmds, startedAt: new Date(Date.now() - 36 * 3600e3), version: "1.0.0" } });
  const agora = Date.now(); const aud = (m, a, t, s, who = "Ana") => db.collection("dash_audit").insertOne({ guildId: h.G_ADMIN, action: a, target: t, summary: s, userName: who, at: new Date(agora - m * 60e3) });
  await aud(5, "message.update", "Painel: Central de Ajuda", "embed 1: title, botões/menus"); await aud(42, "settings.update", "Seja Staff", "Categoria dos tickets, Nome do canal"); await aud(180, "system.toggle", "Níveis", "ativado", "Bruno"); await aud(600, "product.create", "Kit Cristal", "kits");
  ({ sessionCookie } = await import("../server/lib/session.js"));
  console.log(`\n  🐻‍❄️  MODO DEMO (banco em memória + Discord simulado)\n  Entre sem Discord: http://localhost:${PORT}/api/dev/login\n`);
}
handler = (await import("../server/handler.js")).default;

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (DEMO && url.pathname === "/api/dev/login") {
    res.writeHead(302, { "Set-Cookie": sessionCookie({ uid: "999999999999999999", name: "Ana", avatar: "https://cdn.discordapp.com/embed/avatars/1.png", at: "AT", rt: "RT", exp: Date.now() + 6e5 * 1000 }), Location: url.searchParams.get("next") ?? "/dashboard" });
    return res.end();
  }
  if (url.pathname.startsWith("/api/")) return handler(req, res);
  let arq = path.join(raiz, "dist", url.pathname === "/" ? "index.html" : url.pathname);
  if (!arq.startsWith(path.join(raiz, "dist")) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) arq = path.join(raiz, "dist/index.html");
  res.writeHead(200, { "Content-Type": MIME[path.extname(arq)] ?? "application/octet-stream" });
  fs.createReadStream(arq).pipe(res);
}).listen(PORT, () => console.log(`  Dashboard em http://localhost:${PORT}`));
