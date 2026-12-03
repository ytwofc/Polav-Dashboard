import { col, COL } from "./db.js";

/* Histórico de alterações (quem mudou o quê e quando). Falha de log nunca bloqueia a operação. */
export async function logAudit(ctx, guildId, action, target, summary = "") {
  try {
    await (await col(COL.audit)).insertOne({
      guildId, action, target, summary: String(summary).slice(0, 300),
      userId: ctx.user.id, userName: ctx.user.name, at: new Date(),
    });
  } catch (e) {
    console.error("[audit]", e.message);
  }
}
