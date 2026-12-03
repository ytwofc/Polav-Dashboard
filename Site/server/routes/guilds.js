import { allowedPermMask, cfg } from "../lib/config.js";
import { col, COL } from "../lib/db.js";
import * as discord from "../lib/discord.js";
import { requireGuild, requireSession, userGuilds, dashboardRoles } from "../lib/guard.js";
import { getRegistry } from "../lib/registry.js";

const botOnline = (b) => !!b?.lastSeen && Date.now() - new Date(b.lastSeen).getTime() < 120_000;

export const guildRoutes = [
  // servidores que o usuário pode administrar (permissão real consultada no Discord)
  ["GET", "/guilds", async (ctx) => {
    await requireSession(ctx);
    const meus = await userGuilds(ctx);
    const bot = await (await col(COL.bot)).findOne({ _id: "bot" });
    const comBot = new Set((bot?.guilds ?? []).map((g) => g.id));
    const mask = allowedPermMask();
    const docs = await (await col(COL.guilds)).find({ "general.dashboardRoleIds.0": { $exists: true } }).toArray();
    const comCargos = new Map(docs.map((d) => [String(d._id), d.general.dashboardRoleIds]));

    const lista = [];
    for (const g of meus) {
      const admin = g.owner || (BigInt(g.permissions ?? 0) & mask) !== 0n;
      let acesso = admin;
      if (!acesso && comBot.has(g.id) && comCargos.has(g.id)) {
        const m = await discord.getMember(g.id, ctx.session.uid).catch(() => null);
        acesso = !!m?.roles?.some((r) => comCargos.get(g.id).includes(r));
      }
      if (!acesso) continue;
      lista.push({ id: g.id, name: g.name, icon: discord.iconUrl(g), owner: g.owner, botPresent: comBot.has(g.id), inviteUrl: discord.inviteUrl(g.id) });
    }
    lista.sort((a, b) => Number(b.botPresent) - Number(a.botPresent) || a.name.localeCompare(b.name));
    return ctx.json(200, { guilds: lista });
  }],

  ["GET", "/guilds/:id/overview", async (ctx) => {
    const { data, level } = await requireGuild(ctx, ctx.params.id);
    const gid = ctx.params.id;
    const [bot, cfgDoc, reg, audit] = await Promise.all([
      (await col(COL.bot)).findOne({ _id: "bot" }),
      (await col(COL.guilds)).findOne({ _id: gid }),
      getRegistry(),
      (await col(COL.audit)).find({ guildId: gid }).sort({ at: -1 }).limit(8).toArray(),
    ]);
    const sistemas = (reg?.systems ?? []).filter((s) => s.toggle).map((s) => ({
      id: s.id, name: s.name, group: s.group, icon: s.icon,
      enabled: typeof cfgDoc?.systems?.[s.id]?.enabled === "boolean" ? cfgDoc.systems[s.id].enabled : s.defaultEnabled !== false,
    }));
    const info = (bot?.guilds ?? []).find((g) => g.id === gid);
    return ctx.json(200, {
      level,
      guild: { id: gid, name: data.name, icon: discord.iconUrl(data), memberCount: info?.memberCount ?? data.approximate_member_count ?? null },
      bot: { online: botOnline(bot), lastSeen: bot?.lastSeen ?? null, ping: bot?.ping ?? null, startedAt: bot?.startedAt ?? null, version: bot?.version ?? null, avatar: bot?.user?.avatar ?? null },
      registryReady: !!reg,
      shop: !!cfg().shopGuildId && cfg().shopGuildId === gid,
      commands: bot?.commands?.length ?? 0,
      messages: reg?.messages?.length ?? 0,
      customized: await (await col(COL.messages)).countDocuments({ guildId: gid, data: { $ne: null } }),
      systems: sistemas,
      recent: audit.map((a) => ({ action: a.action, target: a.target, summary: a.summary, userName: a.userName, at: a.at })),
    });
  }],

  // canais e cargos do servidor (para os seletores do painel)
  ["GET", "/guilds/:id/discord", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const [channels, roles] = await Promise.all([discord.getChannels(ctx.params.id), discord.getRoles(ctx.params.id)]);
    return ctx.json(200, {
      channels: channels.filter((c) => [0, 4, 5].includes(c.type)).map((c) => ({ id: c.id, name: c.name, type: c.type, parentId: c.parent_id ?? null, position: c.position })),
      roles: roles.filter((r) => r.id !== ctx.params.id).map((r) => ({ id: r.id, name: r.name, color: r.color, position: r.position, managed: !!r.managed })).sort((a, b) => b.position - a.position),
    });
  }],

  ["GET", "/guilds/:id/audit", async (ctx) => {
    await requireGuild(ctx, ctx.params.id);
    const limit = Math.min(Number(ctx.query.limit) || 50, 100);
    const itens = await (await col(COL.audit)).find({ guildId: ctx.params.id }).sort({ at: -1 }).limit(limit).toArray();
    return ctx.json(200, { items: itens.map(({ _id, ...r }) => r) });
  }],
];
