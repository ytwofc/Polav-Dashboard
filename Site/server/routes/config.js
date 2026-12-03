import { col, COL } from "../lib/db.js";
import * as discord from "../lib/discord.js";
import { logAudit } from "../lib/audit.js";
import { requireGuild } from "../lib/guard.js";
import { bad, notFound } from "../lib/http.js";
import { findSystem, getRegistry } from "../lib/registry.js";
import { normalizeSetting } from "../lib/validate.js";

const agora = () => new Date();
const atualiza = async (gid, upd) => (await col(COL.guilds)).updateOne({ _id: gid }, { ...upd, $set: { ...(upd.$set ?? {}), updatedAt: agora() } }, { upsert: true });

export const configRoutes = [
  ["GET", "/guilds/:id/config", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const doc = (await (await col(COL.guilds)).findOne({ _id: ctx.params.id })) ?? {};
    const msgs = await (await col(COL.messages)).find({ guildId: ctx.params.id }).toArray();
    return ctx.json(200, {
      general: doc.general ?? {}, systems: doc.systems ?? {}, settings: doc.settings ?? {}, commands: doc.commands ?? {},
      customized: Object.fromEntries(msgs.filter((m) => m.data).map((m) => [m.key, { updatedAt: m.updatedAt, updatedBy: m.updatedBy?.name ?? null }])),
    });
  }],

  // Bot Setup → geral (só administradores: define quem mais pode usar o painel)
  ["PUT", "/guilds/:id/config/general", async (ctx) => {
    await requireGuild(ctx, ctx.params.id, { need: "admin" });
    const { prefix, dashboardRoleIds } = ctx.body ?? {};
    const set = {};
    if (prefix !== undefined) {
      const p = String(prefix).trim();
      if (!p || p.length > 5 || /\s/.test(p)) throw bad("O prefixo precisa ter de 1 a 5 caracteres, sem espaços.");
      set["general.prefix"] = p;
    }
    if (dashboardRoleIds !== undefined) {
      if (!Array.isArray(dashboardRoleIds) || dashboardRoleIds.length > 10) throw bad("Escolha até 10 cargos.");
      const roles = await discord.getRoles(ctx.params.id);
      for (const r of dashboardRoleIds) if (!roles.some((x) => x.id === r && x.id !== ctx.params.id)) throw bad("Um dos cargos não existe neste servidor.");
      set["general.dashboardRoleIds"] = dashboardRoleIds;
    }
    if (!Object.keys(set).length) throw bad("Nada para salvar.");
    await atualiza(ctx.params.id, { $set: set });
    await logAudit(ctx, ctx.params.id, "general.update", "Bot Setup", Object.keys(set).map((k) => k.replace("general.", "")).join(", "));
    return ctx.json(200, { ok: true });
  }],

  ["PUT", "/guilds/:id/config/systems/:systemId", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const sistema = findSystem(await getRegistry(), ctx.params.systemId);
    if (!sistema?.toggle) throw notFound("Sistema não encontrado.");
    if (typeof ctx.body?.enabled !== "boolean") throw bad("Informe enabled: true ou false.");
    await atualiza(ctx.params.id, { $set: { [`systems.${sistema.id}.enabled`]: ctx.body.enabled } });
    await logAudit(ctx, ctx.params.id, "system.toggle", sistema.name, ctx.body.enabled ? "ativado" : "desativado");
    return ctx.json(200, { ok: true, enabled: ctx.body.enabled });
  }],

  // configurações de um sistema (categoria, cargos, nome dos canais…) — validadas contra o que existe no servidor
  ["PUT", "/guilds/:id/config/settings/:systemId", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const sistema = findSystem(await getRegistry(), ctx.params.systemId);
    if (!sistema) throw notFound("Sistema não encontrado.");
    const valores = ctx.body?.values;
    if (!valores || typeof valores !== "object") throw bad("Envie { values: { chave: valor } }.");

    const [channels, roles] = await Promise.all([discord.getChannels(ctx.params.id), discord.getRoles(ctx.params.id)]);
    const ctxDiscord = { channels, roles: roles.map((r) => ({ ...r, guildId: ctx.params.id })) };
    const set = {}; const unset = {}; const resumo = [];

    for (const [chave, bruto] of Object.entries(valores)) {
      const def = sistema.settings.find((s) => s.key === chave);
      if (!def) throw bad(`Configuração desconhecida: ${chave}`);
      const v = normalizeSetting(def, bruto, ctxDiscord);
      if (v === undefined) unset[`settings.${sistema.id}.${chave}`] = ""; else set[`settings.${sistema.id}.${chave}`] = v;
      resumo.push(def.label);
    }
    await atualiza(ctx.params.id, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
    await logAudit(ctx, ctx.params.id, "settings.update", sistema.name, resumo.join(", "));
    return ctx.json(200, { ok: true });
  }],

  /* ───────── comandos (catálogo real publicado pelo bot) ───────── */
  ["GET", "/guilds/:id/commands", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const bot = await (await col(COL.bot)).findOne({ _id: "bot" });
    const doc = (await (await col(COL.guilds)).findOne({ _id: ctx.params.id })) ?? {};
    return ctx.json(200, { commands: bot?.commands ?? [], overrides: doc.commands ?? {}, synced: !!bot });
  }],

  ["PUT", "/guilds/:id/commands/:name", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const bot = await (await col(COL.bot)).findOne({ _id: "bot" });
    const nome = ctx.params.name;
    const cmd = (bot?.commands ?? []).find((c) => c.name === nome);
    if (!cmd) throw notFound("Comando não encontrado.");
    if (cmd.name === "dashboard") throw bad("Este comando não pode ser desativado.");
    const { enabled, roleIds } = ctx.body ?? {};
    const alvo = {};
    if (enabled !== undefined) { if (typeof enabled !== "boolean") throw bad("enabled inválido."); alvo.enabled = enabled; }
    if (roleIds !== undefined) {
      if (!Array.isArray(roleIds) || roleIds.length > 10) throw bad("Escolha até 10 cargos.");
      const roles = await discord.getRoles(ctx.params.id);
      if (roleIds.some((r) => !roles.some((x) => x.id === r))) throw bad("Um dos cargos não existe neste servidor.");
      alvo.roleIds = roleIds;
    }
    const set = Object.fromEntries(Object.entries(alvo).map(([k, v]) => [`commands.${nome}.${k}`, v]));
    await atualiza(ctx.params.id, { $set: set });
    await logAudit(ctx, ctx.params.id, "command.update", nome, Object.entries(alvo).map(([k, v]) => `${k}=${Array.isArray(v) ? v.length + " cargos" : v}`).join(", "));
    return ctx.json(200, { ok: true });
  }],
];
