import { createContext, useContext, useMemo } from "react";
import { api } from "../lib/api.js";
import { useAsync } from "./useAsync.js";

/* Dados do servidor selecionado: catálogo do bot, configuração salva, canais/cargos do Discord. */
const Ctx = createContext(null);
export const useGuild = () => useContext(Ctx);

export function GuildProvider({ gid, children }) {
  const overview = useAsync(() => api(`/guilds/${gid}/overview`), [gid]);
  const registry = useAsync(() => api("/registry"), [gid]);
  const config = useAsync(() => api(`/guilds/${gid}/config`), [gid]);
  const discord = useAsync(() => api(`/guilds/${gid}/discord`), [gid]);

  const valor = useMemo(() => ({
    gid,
    overview, registry, config, discord,
    reg: registry.data?.registry ?? null,
    cfg: config.data,
    level: overview.data?.level ?? "staff",
    guild: overview.data?.guild ?? null,
    bot: overview.data?.bot ?? null,
    channels: discord.data?.channels ?? [],
    roles: discord.data?.roles ?? [],
    systemById: (id) => registry.data?.registry?.systems?.find((s) => s.id === id),
    messagesOf: (id) => (registry.data?.registry?.messages ?? []).filter((m) => m.system === id),
    refresh: () => { overview.reload(); config.reload(); },
  }), [gid, overview, registry, config, discord]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
