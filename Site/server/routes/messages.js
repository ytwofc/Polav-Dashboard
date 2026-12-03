import { listVars, sanitizeTemplate, summarizeChanges, templatesEqual, validateTemplate } from "../../shared/core.js";
import { col, COL } from "../lib/db.js";
import { logAudit } from "../lib/audit.js";
import { requireGuild } from "../lib/guard.js";
import { bad, notFound } from "../lib/http.js";
import { findMessageDef, getRegistry } from "../lib/registry.js";

const varsUsadas = (tpl) => new Set(listVars(JSON.stringify(tpl).replace(/\\n/g, " ")));

export const messageRoutes = [
  ["GET", "/guilds/:id/messages/:key", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const def = findMessageDef(await getRegistry(), ctx.params.key);
    if (!def) throw notFound("Mensagem não encontrada.");
    const doc = await (await col(COL.messages)).findOne({ _id: `${ctx.params.id}:${def.key}` });
    const pub = await (await col(COL.panels)).findOne({ _id: `${ctx.params.id}:${def.key}` });
    return ctx.json(200, { def, template: doc?.data ?? null, updatedAt: doc?.updatedAt ?? null, updatedBy: doc?.updatedBy?.name ?? null, published: pub ? { channelId: pub.channelId, messageId: pub.messageId } : null });
  }],

  ["PUT", "/guilds/:id/messages/:key", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const def = findMessageDef(await getRegistry(), ctx.params.key);
    if (!def) throw notFound("Mensagem não encontrada.");
    if (!ctx.body?.template || typeof ctx.body.template !== "object") throw bad("Envie { template }.");

    // customId e values vêm SEMPRE do padrão do bot: o painel não consegue quebrar a lógica
    const seguro = sanitizeTemplate(def.default, ctx.body.template);
    const r = validateTemplate(seguro, def.default);
    if (!r.ok) throw bad("A mensagem tem problemas. Corrija e tente de novo.", { errors: r.errors });

    const colecao = await col(COL.messages);
    const id = `${ctx.params.id}:${def.key}`;
    const antes = await colecao.findOne({ _id: id });
    const igualAoPadrao = templatesEqual(seguro, def.default);

    await colecao.updateOne({ _id: id }, {
      $set: { guildId: ctx.params.id, key: def.key, data: igualAoPadrao ? null : seguro, updatedAt: new Date(), updatedBy: { id: ctx.user.id, name: ctx.user.name } },
      $inc: { version: 1 },
    }, { upsert: true });

    const permitidas = new Set([...(reg_globais(await getRegistry())), ...def.vars]);
    const desconhecidas = [...varsUsadas(seguro)].filter((v) => !permitidas.has(v));
    await logAudit(ctx, ctx.params.id, "message.update", def.name, summarizeChanges(antes?.data ?? def.default, seguro).join(", ") || "sem mudanças");
    return ctx.json(200, { ok: true, template: seguro, warnings: desconhecidas.map((v) => `A variável %${v}% não é reconhecida nesta mensagem e aparecerá como texto.`) });
  }],

  // volta ao padrão do bot
  ["DELETE", "/guilds/:id/messages/:key", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const def = findMessageDef(await getRegistry(), ctx.params.key);
    if (!def) throw notFound("Mensagem não encontrada.");
    await (await col(COL.messages)).updateOne({ _id: `${ctx.params.id}:${def.key}` }, {
      $set: { guildId: ctx.params.id, key: def.key, data: null, updatedAt: new Date(), updatedBy: { id: ctx.user.id, name: ctx.user.name } },
    }, { upsert: true });
    await logAudit(ctx, ctx.params.id, "message.reset", def.name, "voltou ao padrão");
    return ctx.json(200, { ok: true });
  }],
];

const reg_globais = (reg) => (reg?.globalVars ?? []).map((v) => v.name);
