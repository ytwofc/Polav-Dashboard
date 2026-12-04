import { assertConfig, cfg } from "./lib/config.js";
import { HttpError, SECURITY_HEADERS, parseCookies } from "./lib/http.js";
import { authRoutes } from "./routes/auth.js";
import { configRoutes } from "./routes/config.js";
import { guildRoutes } from "./routes/guilds.js";
import { jobRoutes } from "./routes/jobs.js";
import { messageRoutes } from "./routes/messages.js";
import { productRoutes } from "./routes/products.js";
import { publicRoutes } from "./routes/public.js";
import { registryRoute } from "./routes/registry.js";

/* Roteador único da API (uma função serverless só: api/[...path].js). */
const ROTAS = [...authRoutes, ...publicRoutes, ...registryRoute, ...guildRoutes, ...configRoutes, ...messageRoutes, ...jobRoutes, ...productRoutes]
  .map(([metodo, padrao, fn]) => ({ metodo, fn, partes: padrao.split("/").filter(Boolean) }));

function casar(metodo, caminho) {
  const seg = caminho.split("/").filter(Boolean);
  let outroMetodo = false;
  for (const r of ROTAS) {
    if (r.partes.length !== seg.length) continue;
    const params = {};
    if (!r.partes.every((p, i) => (p.startsWith(":") ? ((params[p.slice(1)] = decodeURIComponent(seg[i])), true) : p === seg[i]))) continue;
    if (r.metodo === metodo) return { r, params };
    outroMetodo = true;
  }
  return { outroMetodo };
}

async function lerCorpo(req) {
  if (req.body !== undefined && req.body !== null) return typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
  if (typeof req[Symbol.asyncIterator] !== "function") return {};
  const partes = []; let total = 0;
  for await (const p of req) { total += p.length; if (total > 4_200_000) throw new HttpError(413, "Requisição grande demais."); partes.push(p); }
  const texto = Buffer.concat(partes).toString("utf8");
  return texto ? JSON.parse(texto) : {};
}

export default async function handler(req, res) {
  const url = new URL(req.url, "http://x");
  let caminho = url.pathname.replace(/^\/api/, "") || "/";
  // Na Vercel o vercel.json reescreve /api/* para /api/index?__p=<rota>; a rota real vem em __p
  const reescrita = url.searchParams.get("__p");
  if (reescrita !== null) {
    caminho = "/" + reescrita.replace(/^\/+/, "");
    url.searchParams.delete("__p");
  }
  const ctx = {
    req, res, params: {}, query: Object.fromEntries(url.searchParams), body: undefined, cookies: [], session: null, user: null,
    ip: String(req.headers["x-forwarded-for"] ?? req.socket?.remoteAddress ?? "").split(",")[0].trim(),
    json(status, obj) { return { status, type: "application/json; charset=utf-8", body: JSON.stringify(obj) }; },
    send(status, body, type, headers = {}) { return { status, type, body, headers }; },
    redirect(destino) { return { status: 302, headers: { Location: destino }, body: "" }; },
  };

  let saida;
  try {
    const faltando = assertConfig();
    if (faltando.length && !caminho.startsWith("/stats")) throw new HttpError(503, `Servidor sem configuração: ${faltando.join(", ")}`);

    // proteção extra de CSRF: mudanças só vindas do próprio site
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origem = req.headers.origin;
      if (origem && origem !== cfg().baseUrl) throw new HttpError(403, "Origem não permitida.");
    }

    const { r, params, outroMetodo } = casar(req.method, caminho);
    if (!r) throw new HttpError(outroMetodo ? 405 : 404, outroMetodo ? "Método não permitido." : "Rota não encontrada.");
    ctx.params = params;
    if (!["GET", "HEAD"].includes(req.method)) {
      try { ctx.body = await lerCorpo(req); } catch (e) { throw e instanceof HttpError ? e : new HttpError(400, "JSON inválido."); }
    }
    saida = await r.fn(ctx);
  } catch (e) {
    const status = e.status && e.status < 600 ? e.status : 500;
    if (status >= 500) console.error(`[api] ${req.method} ${caminho}:`, e);
    saida = ctx.json(status, { error: { status, message: status >= 500 && !(e instanceof HttpError) ? "Erro interno. Tente novamente." : e.message, ...(e.extra ?? {}) } });
  }

  res.statusCode = saida.status;
  for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, ...(saida.headers ?? {}) })) res.setHeader(k, v);
  if (saida.type) res.setHeader("Content-Type", saida.type);
  if (ctx.cookies.length) res.setHeader("Set-Cookie", ctx.cookies);
  res.end(saida.body);
}
