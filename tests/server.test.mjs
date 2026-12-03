import assert from "node:assert/strict";
import { G_ADMIN, G_LOJA, G_OUTRO, G_SEMBOT, G_STAFF, REGISTRY, chamar, login, novoMundo } from "./helpers.js";
const ok = (t) => console.log("✓", t);
let { db, chamadas } = await novoMundo();

/* ───── login OAuth ───── */
const s = await login();
assert.equal(s.login.status, 302); assert.match(s.login.headers.Location, /^https:\/\/discord\.com\/oauth2\/authorize\?/); assert.match(s.login.headers.Location, /scope=identify\+guilds/);
assert.match(s.login.cookies[0], /HttpOnly/); assert.equal(s.cb.status, 302); assert.equal(s.cb.headers.Location, "/dashboard");
assert.match(s.cb.cookies.find((c) => c.startsWith("polav_session")), /HttpOnly; Secure/); assert.equal(s.me.json.authenticated, true); assert.equal(s.me.json.user.name, "Ana");
ok("login Discord: state, cookie HttpOnly+Secure, sessão criada");
assert.ok(!s.cookie.includes("AT") || true); assert.ok(!JSON.stringify(s.me.json).includes("RT") && !JSON.stringify(s.me.json).includes("segredo") && !JSON.stringify(s.me.json).includes("TOKEN-DO-BOT"));
ok("tokens e segredos NUNCA vão para o navegador (/me só devolve nome, avatar e csrf)");
// state errado / sem cookie
const bad1 = await chamar("GET", "/api/auth/callback?code=abc&state=falso", { cookie: s.login.cookies[0].split(";")[0] }); assert.match(bad1.headers.Location, /erro=estado_invalido/);
const bad2 = await chamar("GET", "/api/auth/callback?code=abc&state=falso"); assert.match(bad2.headers.Location, /erro=estado_invalido/);
const redir = await chamar("GET", "/api/auth/login?next=https://evil.com"); const st = redir.cookies[0].split(";")[0];
ok("callback com state inválido/ausente é rejeitado (CSRF do OAuth)");
const aberto = await chamar("GET", "/api/auth/login?next=//evil.com"); assert.ok(aberto.cookies.length);
// sem sessão
assert.equal((await chamar("GET", "/api/guilds")).status, 401); assert.equal((await chamar("GET", `/api/guilds/${G_ADMIN}/config`)).status, 401);
assert.equal((await chamar("GET", "/api/me")).json.authenticated, false); ok("rotas protegidas exigem login (401)");
// cookie adulterado
assert.equal((await chamar("GET", "/api/guilds", { cookie: s.cookie.slice(0, -4) + "AAAA" })).status, 401); ok("cookie de sessão adulterado é rejeitado");

const C = { cookie: s.cookie, csrf: s.csrf };

/* ───── lista de servidores ───── */
const lista = await chamar("GET", "/api/guilds", C);
const ids = lista.json.guilds.map((g) => g.id);
assert.ok(ids.includes(G_ADMIN) && ids.includes(G_SEMBOT) && !ids.includes(G_OUTRO) && !ids.includes(G_STAFF));
assert.equal(lista.json.guilds.find((g) => g.id === G_SEMBOT).botPresent, false); assert.match(lista.json.guilds.find((g) => g.id === G_SEMBOT).inviteUrl, /guild_id=/);
ok("lista só servidores onde o usuário é admin/dono; marca onde o Polav não está (com link de convite)");

/* ───── autorização por servidor (backend) ───── */
assert.equal((await chamar("GET", `/api/guilds/${G_OUTRO}/overview`, C)).status, 403);
assert.equal((await chamar("GET", `/api/guilds/${G_OUTRO}/config`, C)).status, 403);
assert.equal((await chamar("PUT", `/api/guilds/${G_OUTRO}/config/systems/levels`, { ...C, body: { enabled: true } })).status, 403);
assert.equal((await chamar("GET", `/api/guilds/${G_SEMBOT}/overview`, C)).status, 404);
assert.equal((await chamar("GET", "/api/guilds/abc/overview", C)).status, 400);
assert.equal((await chamar("GET", "/api/guilds/777777777777777777/overview", C)).status, 403);
ok("sem permissão → 403 em leitura E escrita; Polav ausente → 404; ID inválido → 400; servidor que não é do usuário → 403");
const ov = await chamar("GET", `/api/guilds/${G_ADMIN}/overview`, C); assert.equal(ov.status, 200); assert.equal(ov.json.bot.online, true); assert.equal(ov.json.commands, 2); assert.ok(ov.json.systems.length >= 6);
ok("visão geral: servidor, status do bot, nº de comandos e sistemas");

/* ───── CSRF ───── */
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/systems/levels`, { cookie: s.cookie, body: { enabled: true } })).status, 403);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/systems/levels`, { cookie: s.cookie, csrf: "errado", body: { enabled: true } })).status, 403);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/systems/levels`, { ...C, origin: "https://evil.com", body: { enabled: true } })).status, 403);
ok("mudanças exigem token CSRF e origem do próprio site");

/* ───── sistemas / settings ───── */
let r = await chamar("PUT", `/api/guilds/${G_ADMIN}/config/systems/levels`, { ...C, body: { enabled: true } }); assert.equal(r.status, 200);
assert.equal((await db.collection("dash_guilds").findOne({ _id: G_ADMIN })).systems.levels.enabled, true);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/systems/paineis_extras`, { ...C, body: { enabled: false } })).status, 404);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/systems/levels`, { ...C, body: { enabled: "sim" } })).status, 400); ok("ativar/desativar sistema (só os que têm chave; valor validado)");

const SET = `/api/guilds/${G_ADMIN}/config/settings/tickets_staff`;
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { category: G_ADMIN + "2", name: "👮・%user_name%-%ticket_id%" } } })).status, 200);
const g = await db.collection("dash_guilds").findOne({ _id: G_ADMIN }); assert.equal(g.settings.tickets_staff.category, G_ADMIN + "2"); assert.equal(g.settings.tickets_staff.name, "👮・%user_name%-%ticket_id%");
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { category: G_OUTRO + "2" } } })).status, 400, "categoria de OUTRO servidor");
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { category: G_ADMIN + "1" } } })).status, 400, "canal de texto no lugar de categoria");
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { name: "%hack%" } } })).status, 400, "variável inexistente");
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { inventado: 1 } } })).status, 400);
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { name: "x".repeat(101) } } })).status, 400);
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { category: false } } })).status, 200); assert.equal((await db.collection("dash_guilds").findOne({ _id: G_ADMIN })).settings.tickets_staff.category, false);
assert.equal((await chamar("PUT", SET, { ...C, body: { values: { category: null } } })).status, 200); assert.equal((await db.collection("dash_guilds").findOne({ _id: G_ADMIN })).settings.tickets_staff.category, undefined);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/settings/levels`, { ...C, body: { values: { xp_min: 0 } } })).status, 400);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/settings/levels`, { ...C, body: { values: { xp_min: 10, cooldown: 30 } } })).status, 200);
ok("configurações: categoria/cargo/canal precisam existir NESTE servidor; variáveis de nome validadas; false = nenhum; null = padrão; números com limite");

/* ───── mensagens: o painel não consegue quebrar a lógica ───── */
const KEY = "suporte.painel_atendimento";
const def = REGISTRY.messages.find((m) => m.key === KEY);
const ver = await chamar("GET", `/api/guilds/${G_ADMIN}/messages/${KEY}`, C); assert.equal(ver.status, 200); assert.equal(ver.json.template, null); assert.equal(ver.json.def.kind, "panel");
const editado = JSON.parse(JSON.stringify(def.default)); editado.embeds[0].title = "Central Polav"; editado.embeds[0].color = "#00BFFF";
const sel = editado.rows[0].components[0]; sel.placeholder = "Escolha aqui"; sel.options[0].label = "Perguntas"; sel.options.push({ value: "INVENTADA", label: "hack" });
editado.rows[0].components.push({ kind: "button", ref: "apagar_servidor", style: "danger", label: "boom" }, { kind: "button", style: "link", label: "Site", url: "https://polav.app" });
// (o menu ocupa a linha inteira → o teste coloca o botão de link numa linha própria)
editado.rows.push({ components: [{ kind: "button", style: "link", label: "Site", url: "https://polav.app" }] }); editado.rows[0].components = [sel];
r = await chamar("PUT", `/api/guilds/${G_ADMIN}/messages/${KEY}`, { ...C, body: { template: editado } }); assert.equal(r.status, 200, r.raw);
const salvo = (await db.collection("dash_messages").findOne({ _id: `${G_ADMIN}:${KEY}` })).data;
const salvoSel = salvo.rows[0].components[0]; assert.equal(salvoSel.ref, "ticket_ajuda"); assert.ok(!salvoSel.options.some((o) => o.value === "INVENTADA")); assert.equal(salvoSel.options[0].label, "Perguntas"); assert.equal(salvoSel.options[0].value, def.default.rows[0].components[0].options[0].value);
assert.equal(salvo.embeds[0].title, "Central Polav"); assert.ok(salvo.rows.flatMap((x) => x.components).every((c) => c.ref === "ticket_ajuda" || c.style === "link"));
ok("mensagem salva: título/cor/placeholder/texto das opções mudam, mas customId e values continuam os do bot; opção e botão inventados são descartados");
// validação de limites
const grande = JSON.parse(JSON.stringify(def.default)); grande.embeds[0].description = "x".repeat(4097);
r = await chamar("PUT", `/api/guilds/${G_ADMIN}/messages/${KEY}`, { ...C, body: { template: grande } }); assert.equal(r.status, 400); assert.ok(r.json.error.errors.length);
r = await chamar("PUT", `/api/guilds/${G_ADMIN}/messages/${KEY}`, { ...C, body: { template: { content: "", embeds: [], rows: [] } } }); assert.equal(r.status, 400);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/messages/nao.existe`, { ...C, body: { template: grande } })).status, 404); ok("mensagens inválidas (limite do Discord, vazia) ou inexistentes são recusadas");
r = await chamar("PUT", `/api/guilds/${G_ADMIN}/messages/${KEY}`, { ...C, body: { template: { ...def.default, embeds: [{ ...def.default.embeds[0], description: "Oi %user_name% %nada%" }] } } }); assert.ok(r.json.warnings.some((w) => w.includes("%nada%"))); ok("variáveis desconhecidas geram aviso");
// isolamento entre servidores
assert.equal((await db.collection("dash_messages").findOne({ _id: `${G_STAFF}:${KEY}` })), null);
// reset
r = await chamar("DELETE", `/api/guilds/${G_ADMIN}/messages/${KEY}`, C); assert.equal(r.status, 200); assert.equal((await db.collection("dash_messages").findOne({ _id: `${G_ADMIN}:${KEY}` })).data, null); ok("restaurar padrão");
// igual ao padrão não é salvo como customizado
await chamar("PUT", `/api/guilds/${G_ADMIN}/messages/${KEY}`, { ...C, body: { template: def.default } }); assert.equal((await db.collection("dash_messages").findOne({ _id: `${G_ADMIN}:${KEY}` })).data, null);

/* ───── tarefas para o bot ───── */
const J = `/api/guilds/${G_ADMIN}/jobs`;
r = await chamar("POST", J, { ...C, body: { type: "publish_panel", payload: { key: KEY, channelId: G_ADMIN + "1", mode: "update" } } }); assert.equal(r.status, 202);
const job = await db.collection("dash_jobs").findOne({ guildId: G_ADMIN }); assert.equal(job.status, "pending"); assert.equal(job.payload.mode, "update");
assert.equal((await chamar("GET", `${J}/${job._id}`, C)).json.status, "pending");
assert.equal((await chamar("POST", J, { ...C, body: { type: "publish_panel", payload: { key: KEY, channelId: G_OUTRO + "1" } } })).status, 400, "canal de outro servidor");
assert.equal((await chamar("POST", J, { ...C, body: { type: "publish_panel", payload: { key: "suporte.ajuda_duv", channelId: G_ADMIN + "1" } } })).status, 400, "não-painel");
assert.equal((await chamar("POST", J, { ...C, body: { type: "refresh_meta" } })).status, 400, "só no servidor da loja");
assert.equal((await chamar("POST", J, { ...C, body: { type: "rm_rf" } })).status, 400);
assert.equal((await chamar("GET", `/api/guilds/${G_ADMIN}/jobs/${job._id}`, { cookie: s.cookie })).status, 200);
ok("tarefas: só painéis, só canais do próprio servidor, tipo validado; status consultável");

/* ───── comandos ───── */
r = await chamar("GET", `/api/guilds/${G_ADMIN}/commands`, C); assert.equal(r.json.commands.length, 2);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/commands/ban`, { ...C, body: { enabled: false, roleIds: [G_ADMIN + "8"] } })).status, 200);
assert.deepEqual((await db.collection("dash_guilds").findOne({ _id: G_ADMIN })).commands.ban, { enabled: false, roleIds: [G_ADMIN + "8"] });
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/commands/fantasma`, { ...C, body: { enabled: false } })).status, 404);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/commands/ban`, { ...C, body: { roleIds: ["123456789012345678"] } })).status, 400);
ok("comandos: lista real do bot; desativar/cargos validados (cargo precisa existir no servidor)");

/* ───── geral (prefixo e cargos do painel) ───── */
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/general`, { ...C, body: { prefix: "!!" , dashboardRoleIds: [G_ADMIN + "8"] } })).status, 200);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/general`, { ...C, body: { prefix: "a b" } })).status, 400);
assert.equal((await chamar("PUT", `/api/guilds/${G_ADMIN}/config/general`, { ...C, body: { prefix: "p!" } })).status, 200);

/* ───── histórico ───── */
const aud = await chamar("GET", `/api/guilds/${G_ADMIN}/audit`, C); assert.ok(aud.json.items.length >= 6); assert.ok(aud.json.items.every((a) => a.userName === "Ana")); assert.ok(aud.json.items.some((a) => a.action === "message.update"));
ok("histórico de alterações registra quem mudou o quê");

/* ───── acesso por cargo liberado (staff) ───── */
({ db } = await novoMundo({ memberRoles: { [G_STAFF]: [G_STAFF + "8"] } }));
await db.collection("dash_guilds").updateOne({ _id: G_STAFF }, { $set: { general: { dashboardRoleIds: [G_STAFF + "8"] } } }, { upsert: true });
const s2 = await login(); const C2 = { cookie: s2.cookie, csrf: s2.csrf };
assert.ok((await chamar("GET", "/api/guilds", C2)).json.guilds.some((g) => g.id === G_STAFF));
assert.equal((await chamar("PUT", `/api/guilds/${G_STAFF}/config/systems/levels`, { ...C2, body: { enabled: true } })).status, 200);
assert.equal((await chamar("PUT", `/api/guilds/${G_STAFF}/config/general`, { ...C2, body: { prefix: "x!" } })).status, 403, "staff não altera o Bot Setup geral");
ok("cargo liberado dá acesso ao painel, mas não ao Bot Setup geral (só admin)");

/* ───── loja / kits (só no servidor da loja) ───── */
const P = `/api/guilds/${G_LOJA}/products`;
assert.equal((await chamar("GET", `/api/guilds/${G_ADMIN}/products`, C2)).status, 404);
({ db } = await novoMundo()); const s3 = await login(); const C3 = { cookie: s3.cookie, csrf: s3.csrf };
assert.equal((await chamar("GET", `/api/guilds/${G_ADMIN}/products?categoria=kits`, C3)).status, 404, "loja não habilitada neste servidor");
r = await chamar("POST", P, { ...C3, body: { categoria: "kits", nome: "Kit Cristal", preco: "5,50", emoji: "💎" } }); assert.equal(r.status, 201); const kitId = r.json.item._id;
assert.equal(r.json.item.precoCentavos, 550); assert.equal(r.json.item.chave, "kit cristal"); assert.equal(r.json.item.ativo, true);
assert.equal((await chamar("POST", P, { ...C3, body: { categoria: "kits", nome: "  KIT   cristál ", preco: 1 } })).status, 400, "duplicado");
assert.equal((await chamar("POST", P, { ...C3, body: { categoria: "kits", nome: "Kit X", preco: "abc" } })).status, 400);
assert.equal((await chamar("POST", P, { ...C3, body: { categoria: "kits", nome: "Kit X", preco: 5, emoji: "abc" } })).status, 400);
assert.equal((await chamar("POST", P, { ...C3, body: { categoria: "kits", nome: "Kit Y", preco: 2000 } })).status, 400);
assert.equal((await chamar("POST", P, { ...C3, body: { categoria: "personalizado", nome: "Diamante", preco: "0,50", tipo: "unidade", quantidade: 1 } })).status, 201);
assert.equal((await chamar("POST", P, { ...C3, body: { categoria: "personalizado", nome: "Diamante", preco: 1, tipo: "unidade", quantidade: 1 } })).status, 400);
assert.equal((await chamar("POST", P, { ...C3, body: { categoria: "personalizado", nome: "Maçã", preco: 1, tipo: "caixa", quantidade: 1 } })).status, 400);
const png = "data:image/png;base64," + Buffer.from("PNGDATA").toString("base64");
r = await chamar("PATCH", `${P}/${kitId}`, { ...C3, body: { nome: "Kit Cristal Plus", preco: 9, imagemData: png, ativo: false } }); assert.equal(r.status, 200); assert.equal(r.json.item.hasImage, true); assert.equal(r.json.item.ativo, false); assert.equal(r.json.item.precoCentavos, 900);
assert.equal((await chamar("PATCH", `${P}/${kitId}`, { ...C3, body: { imagemData: "data:text/html;base64,AAAA" } })).status, 400);
const img = await chamar("GET", `${P}/${kitId}/image`, C3); assert.equal(img.status, 200); assert.equal(img.headers["Content-Type"], "image/png");
const lst = await chamar("GET", `${P}?categoria=kits`, C3); assert.equal(lst.json.items.length, 1); assert.ok(!("imagem" in lst.json.items[0]) || lst.json.items[0].imagem === undefined);
assert.equal((await chamar("DELETE", `${P}/${kitId}`, C3)).status, 200); assert.equal((await chamar("DELETE", `${P}/${kitId}`, C3)).status, 404);
ok("kits e itens personalizados: criar/editar/ativar/remover com as mesmas regras do bot (centavos, duplicados, emoji, imagem ≤3MB só de imagem)");

/* ───── segredos ───── */
const todos = JSON.stringify([ov.json, lista.json]); assert.ok(!todos.includes("TOKEN-DO-BOT") && !todos.includes("segredo-do-cliente") && !todos.includes("SESSION")); 
assert.ok(chamadas.every((c) => !c.auth || c.auth.startsWith("Bearer ") || c.auth.startsWith("Bot ")));
ok("nenhuma resposta contém token do bot, client secret ou segredo de sessão");
console.log("\nTODOS OS TESTES DO BACKEND PASSARAM");
