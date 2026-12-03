import crypto from "node:crypto";

const chave = (segredo) => crypto.createHash("sha256").update(String(segredo)).digest();

// AES-256-GCM: o conteúdo da sessão (inclui tokens do Discord) fica cifrado no cookie.
export function seal(obj, segredo) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", chave(segredo), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64url");
}

export function unseal(texto, segredo) {
  try {
    const buf = Buffer.from(String(texto), "base64url");
    if (buf.length < 29) return null;
    const d = crypto.createDecipheriv("aes-256-gcm", chave(segredo), buf.subarray(0, 12));
    d.setAuthTag(buf.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8"));
  } catch {
    return null;
  }
}

export const randomToken = (n = 24) => crypto.randomBytes(n).toString("base64url");

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
