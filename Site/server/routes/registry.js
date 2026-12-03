import { getRegistry } from "../lib/registry.js";
import { requireSession } from "../lib/guard.js";

export const registryRoute = [
  // catálogo publicado pelo bot (sistemas, mensagens padrão, configurações, variáveis)
  ["GET", "/registry", async (ctx) => {
    await requireSession(ctx);
    const reg = await getRegistry();
    return ctx.json(200, { ready: !!reg, registry: reg });
  }],
];
