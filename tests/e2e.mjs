// Teste de ponta a ponta no navegador (modo demo): navega pelas páginas, confere erros e tira capturas.
import { chromium } from "playwright";
const BASE = process.env.BASE ?? "http://localhost:3100", G = "111111111111111111", OUT = process.env.OUT ?? "/home/claude/dash/shots";
const browser = await chromium.launch();
const erros = [];
async function pagina(viewport, nome) {
  const ctx = await browser.newContext({ viewport });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erros.push(`[${nome}] pageerror: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !/fonts\.g|ERR_INTERNET|ERR_NAME|Failed to load resource/.test(m.text())) erros.push(`[${nome}] console: ${m.text().slice(0, 160)}`); });
  return { ctx, p };
}
const D = { width: 1366, height: 860 }, M = { width: 390, height: 800 };
let { ctx, p } = await pagina(D, "desktop");
await p.goto(BASE + "/"); await p.waitForSelector(".hero h1"); await p.screenshot({ path: `${OUT}/01-landing.png` });
await p.goto(BASE + "/saiba-mais"); await p.waitForSelector(".about-block"); await p.screenshot({ path: `${OUT}/02-saiba-mais.png`, fullPage: false });
// sem login → redireciona para o OAuth do Discord
const r = await p.goto(BASE + "/dashboard", { waitUntil: "commit" }).catch(() => null); await p.waitForTimeout(800); console.log("sem login →", p.url().slice(0, 60));
await p.goto(BASE + "/api/dev/login"); await p.waitForSelector(".server-card"); await p.screenshot({ path: `${OUT}/03-servidores.png` });
const passos = [["", "04-visao-geral", ".hero-guild"], ["/setup", "05-bot-setup", ".card"], ["/systems", "06-sistemas", ".card"], ["/commands", "07-comandos", ".tbl"], ["/messages", "08-mensagens", ".msg-row"], ["/s/tickets_suporte", "09-sistema", ".msg-row"], ["/messages/suporte.painel_atendimento", "10-editor", ".editor"], ["/general", "11-geral", ".card"], ["/audit", "12-historico", ".tbl"]];
for (const [rota, nome, sel] of passos) { await p.goto(`${BASE}/dashboard/${G}${rota}`); await p.waitForSelector(sel, { timeout: 8000 }).catch(() => erros.push(`${nome}: seletor ${sel} não apareceu`)); await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/${nome}.png` }); }

// ───── fluxo real: editar mensagem, ver a prévia mudar, salvar ─────
await p.goto(`${BASE}/dashboard/${G}/messages/suporte.painel_atendimento`); await p.waitForSelector(".editor");
const titulo = p.locator(".sect").nth(1).locator("input.input").first();
await titulo.fill("Central Polav ❄️ %user_name%"); await p.waitForTimeout(200);
const prev = await p.locator(".dc .e-title").innerText(); console.log("prévia do título:", prev);
if (!prev.includes("Central Polav")) erros.push("prévia não refletiu o título");
await p.locator(".savebar button.primary").click(); await p.waitForSelector(".toast.ok", { timeout: 5000 }).catch(() => erros.push("salvar: toast de sucesso não apareceu")); await p.screenshot({ path: `${OUT}/13-editor-salvo.png` });
// ids travados: o editor mostra o cadeado e não permite remover
const travados = await p.locator(".lock").count(); console.log("itens travados (customId/value) visíveis:", travados); if (!travados) erros.push("cadeados não apareceram");
// prévia do menu
await p.locator(".dc-sel-b").first().click(); await p.waitForSelector(".dc-opt"); await p.screenshot({ path: `${OUT}/14-previa-menu.png` });
// toggle de sistema
await p.goto(`${BASE}/dashboard/${G}/systems`); await p.waitForSelector(".switch"); const antes = await p.locator(".switch").first().getAttribute("aria-checked"); await p.locator(".switch").first().click(); await p.waitForSelector(".toast"); const depois = await p.locator(".switch").first().getAttribute("aria-checked"); console.log("toggle:", antes, "→", depois); if (antes === depois) erros.push("toggle não mudou");
await ctx.close();

// ───── celular ─────
({ ctx, p } = await pagina(M, "mobile"));
await p.goto(BASE + "/"); await p.waitForSelector(".hero h1"); await p.screenshot({ path: `${OUT}/20-m-landing.png` });
await p.goto(BASE + "/api/dev/login"); await p.waitForSelector(".server-card");
await p.goto(`${BASE}/dashboard/${G}`); await p.waitForSelector(".hero-guild"); await p.screenshot({ path: `${OUT}/21-m-visao.png` });
await p.locator(".burger").click(); await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/22-m-menu.png` });
await p.goto(`${BASE}/dashboard/${G}/messages/suporte.painel_atendimento`); await p.waitForSelector(".editor"); await p.screenshot({ path: `${OUT}/23-m-editor.png` });
const larguraDoc = await p.evaluate(() => document.documentElement.scrollWidth); console.log("largura do documento no celular:", larguraDoc); if (larguraDoc > 395) erros.push(`overflow horizontal no celular: ${larguraDoc}px`);
await ctx.close(); await browser.close();
console.log(erros.length ? "✗ PROBLEMAS:\n" + erros.join("\n") : "✓ nenhum erro de console/página; fluxos OK");
process.exitCode = erros.length ? 1 : 0;
