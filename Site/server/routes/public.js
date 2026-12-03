import { col, COL } from "../lib/db.js";
import * as discord from "../lib/discord.js";

export const publicRoutes = [
  // dados públicos da landing page (sem informação sensível)
  ["GET", "/stats", async (ctx) => {
    const b = await (await col(COL.bot)).findOne({ _id: "bot" });
    const online = !!b?.lastSeen && Date.now() - new Date(b.lastSeen).getTime() < 120_000;
    return ctx.json(200, { online, guilds: b?.guilds?.length ?? 0, commands: b?.commands?.length ?? 0 });
  }],
  ["GET", "/invite", async (ctx) => ctx.json(200, { url: discord.inviteUrl(ctx.query.guild && /^\d{17,20}$/.test(ctx.query.guild) ? ctx.query.guild : undefined) })],
];
