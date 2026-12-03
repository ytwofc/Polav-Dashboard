import { api } from "./api.js";

// Pede ao bot para executar algo (publicar painel, enviar prévia…) e aguarda o resultado.
export async function runJob(gid, type, payload = {}) {
  const { id } = await api(`/guilds/${gid}/jobs`, { method: "POST", body: { type, payload } });
  for (let i = 0; i < 24; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const j = await api(`/guilds/${gid}/jobs/${id}`);
    if (j.status === "done") return j.result;
    if (j.status === "error") throw new Error(j.error || "O bot não conseguiu executar a tarefa.");
  }
  throw new Error("O bot demorou para responder. Ele está online? Verifique o status no topo da página.");
}
