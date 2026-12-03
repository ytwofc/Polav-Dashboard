// Cliente da API (mesma origem). O token CSRF vem de /api/me e vai em toda mudança.
let csrf = null;
export const setCsrf = (t) => { csrf = t; };

export class ApiError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}

export async function api(caminho, { method = "GET", body } = {}) {
  const res = await fetch(`/api${caminho}`, {
    method, credentials: "same-origin",
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(csrf && method !== "GET" ? { "x-csrf-token": csrf } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let dados = null;
  try { dados = await res.json(); } catch { /* sem corpo */ }
  if (!res.ok) throw new ApiError(res.status, dados?.error?.message ?? `Erro ${res.status}`, dados?.error);
  return dados;
}
