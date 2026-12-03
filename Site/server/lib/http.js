export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const bad = (msg, extra) => new HttpError(400, msg, extra);
export const unauthorized = (msg = "Faça login para continuar.") => new HttpError(401, msg);
export const forbidden = (msg = "Você não tem permissão para isso.") => new HttpError(403, msg);
export const notFound = (msg = "Não encontrado.") => new HttpError(404, msg);

export function parseCookies(header = "") {
  const out = {};
  for (const parte of header.split(";")) {
    const i = parte.indexOf("=");
    if (i < 0) continue;
    out[parte.slice(0, i).trim()] = decodeURIComponent(parte.slice(i + 1).trim());
  }
  return out;
}

export function serializeCookie(nome, valor, { maxAge, secure, httpOnly = true, sameSite = "Lax", path = "/" } = {}) {
  let c = `${nome}=${encodeURIComponent(valor)}; Path=${path}; SameSite=${sameSite}`;
  if (httpOnly) c += "; HttpOnly";
  if (secure) c += "; Secure";
  if (maxAge !== undefined) c += `; Max-Age=${maxAge}`;
  return c;
}

export const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "same-origin",
  "Cache-Control": "no-store",
};
