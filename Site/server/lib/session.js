import { cfg } from "./config.js";
import { parseCookies, serializeCookie } from "./http.js";
import { randomToken, seal, unseal } from "./crypto.js";

export const COOKIE = "polav_session";
export const COOKIE_STATE = "polav_oauth";
const SETE_DIAS = 7 * 24 * 3600;

export function readSession(req) {
  const c = cfg();
  const bruto = parseCookies(req.headers.cookie)[COOKIE];
  if (!bruto) return null;
  const s = unseal(bruto, c.sessionSecret);
  if (!s || !s.uid || s.iat + SETE_DIAS * 1000 < Date.now()) return null;
  return s;
}

export function sessionCookie(dados) {
  const c = cfg();
  const valor = seal({ ...dados, iat: dados.iat ?? Date.now(), csrf: dados.csrf ?? randomToken(18) }, c.sessionSecret);
  return serializeCookie(COOKIE, valor, { maxAge: SETE_DIAS, secure: c.secure });
}

export const clearSessionCookie = () => serializeCookie(COOKIE, "", { maxAge: 0, secure: cfg().secure });

export function stateCookie(estado) {
  const c = cfg();
  return serializeCookie(COOKIE_STATE, seal(estado, c.sessionSecret), { maxAge: 600, secure: c.secure });
}

export const readState = (req) => {
  const bruto = parseCookies(req.headers.cookie)[COOKIE_STATE];
  return bruto ? unseal(bruto, cfg().sessionSecret) : null;
};
export const clearStateCookie = () => serializeCookie(COOKIE_STATE, "", { maxAge: 0, secure: cfg().secure });
