import { col, COL, isOid, toOid } from "../lib/db.js";
import * as discord from "../lib/discord.js";
import { logAudit } from "../lib/audit.js";
import { requireGuild } from "../lib/guard.js";
import { bad, notFound } from "../lib/http.js";
import { cfg } from "../lib/config.js";
import { findMessageDef, getRegistry } from "../lib/registry.js";

/* Tarefas para o bot executar (ele é quem fala com o Discord): publicar painel, enviar prévia, atualizar canais. */
export const jobRoutes = [
  ["POST", "/guilds/:id/jobs", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const gid = ctx.params.id;
    const { type, payload = {} } = ctx.body ?? {};
    const jobs = await col(COL.jobs);

    if ((await jobs.countDocuments({ guildId: gid, status: { $in: ["pending", "running"] } })) >= 5) throw bad("Já existem tarefas em andamento. Aguarde alguns segundos.");

    let limpo = {};
    if (type === "publish_panel" || type === "send_test") {
      const def = findMessageDef(await getRegistry(), payload.key);
      if (!def) throw notFound("Mensagem não encontrada.");
      if (type === "publish_panel" && def.kind !== "panel") throw bad("Somente painéis podem ser publicados.");
      const channels = await discord.getChannels(gid);
      if (!channels.some((c) => c.id === payload.channelId && [0, 5].includes(c.type))) throw bad("Escolha um canal de texto deste servidor.");
      limpo = { key: def.key, channelId: payload.channelId, ...(type === "publish_panel" ? { mode: payload.mode === "update" ? "update" : "send" } : {}) };
    } else if (type === "refresh_kits_channel" || type === "refresh_meta") {
      if (!cfg().shopGuildId || cfg().shopGuildId !== gid) throw bad("Este recurso só existe no servidor principal da loja.");
    } else throw bad("Tipo de tarefa inválido.");

    const r = await jobs.insertOne({ guildId: gid, type, payload: limpo, status: "pending", createdAt: new Date(), createdBy: ctx.user.id, attempts: 0 });
    await logAudit(ctx, gid, `job.${type}`, limpo.key ?? type, limpo.channelId ? `canal ${limpo.channelId}` : "");
    return ctx.json(202, { id: String(r.insertedId) });
  }],

  ["GET", "/guilds/:id/jobs/:jobId", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const filtro = { _id: ctx.params.jobId, guildId: ctx.params.id };
    let job = await (await col(COL.jobs)).findOne(filtro);
    if (!job && isOid(ctx.params.jobId)) job = await (await col(COL.jobs)).findOne({ _id: toOid(ctx.params.jobId), guildId: ctx.params.id });
    if (!job) throw notFound("Tarefa não encontrada.");
    return ctx.json(200, { status: job.status, result: job.result ?? null, error: job.error ?? null });
  }],
];
