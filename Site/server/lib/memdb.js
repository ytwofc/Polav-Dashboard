import crypto from "node:crypto";

/* Banco em memória com o subconjunto da API do MongoDB que o servidor usa.
   Só para desenvolvimento local e testes (DASH_MEMORY_DB=1). */
const get = (o, caminho) => caminho.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);
const set = (o, caminho, v) => { const p = caminho.split("."); let x = o; for (const k of p.slice(0, -1)) x = x[k] ??= {}; x[p.at(-1)] = v; };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function casa(doc, filtro) {
  return Object.entries(filtro).every(([k, v]) => {
    if (k === "$or") return v.some((f) => casa(doc, f));
    if (k === "$and") return v.every((f) => casa(doc, f));
    const x = get(doc, k);
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && Object.keys(v).some((o) => o.startsWith("$"))) {
      return Object.entries(v).every(([op, val]) => {
        if (op === "$in") return val.some((y) => igual(x, y));
        if (op === "$nin") return !val.some((y) => igual(x, y));
        if (op === "$ne") return !igual(x, val);
        if (op === "$gt") return x > val;
        if (op === "$gte") return x >= val;
        if (op === "$lt") return x < val;
        if (op === "$exists") return (x !== undefined) === val;
        return false;
      });
    }
    return igual(x, v);
  });
}

function aplicar(doc, upd, inserindo) {
  if (inserindo) Object.assign(doc, structuredClone(upd.$setOnInsert ?? {}));
  for (const [k, v] of Object.entries(upd.$set ?? {})) set(doc, k, structuredClone(v));
  for (const k of Object.keys(upd.$unset ?? {})) { const p = k.split("."); let x = doc; for (const q of p.slice(0, -1)) x = x?.[q]; if (x) delete x[p.at(-1)]; }
  for (const [k, v] of Object.entries(upd.$inc ?? {})) set(doc, k, (get(doc, k) ?? 0) + v);
  for (const [k, v] of Object.entries(upd.$push ?? {})) set(doc, k, [...(get(doc, k) ?? []), v]);
}

class Cursor {
  constructor(docs) { this.docs = docs; }
  sort(o) { const [[k, d]] = Object.entries(o); this.docs.sort((a, b) => (get(a, k) > get(b, k) ? 1 : -1) * d); return this; }
  skip(n) { this.docs = this.docs.slice(n); return this; }
  limit(n) { this.docs = this.docs.slice(0, n); return this; }
  async toArray() { return structuredClone(this.docs); }
}

class Collection {
  constructor() { this.docs = []; }
  find(filtro = {}) { return new Cursor(this.docs.filter((d) => casa(d, filtro))); }
  async findOne(filtro = {}) { const d = this.docs.find((x) => casa(x, filtro)); return d ? structuredClone(d) : null; }
  async insertOne(doc) { const d = structuredClone({ _id: crypto.randomBytes(12).toString("hex"), ...doc }); this.docs.push(d); return { insertedId: d._id }; }
  async updateOne(filtro, upd, { upsert = false } = {}) {
    let d = this.docs.find((x) => casa(x, filtro));
    if (!d && upsert) { d = {}; for (const [k, v] of Object.entries(filtro)) if (!k.startsWith("$") && !(v && typeof v === "object")) set(d, k, v); if (!d._id) d._id = crypto.randomBytes(12).toString("hex"); this.docs.push(d); aplicar(d, upd, true); return { matchedCount: 0, upsertedCount: 1 }; }
    if (!d) return { matchedCount: 0 };
    aplicar(d, upd, false); return { matchedCount: 1, modifiedCount: 1 };
  }
  async deleteOne(filtro) { const i = this.docs.findIndex((x) => casa(x, filtro)); if (i >= 0) this.docs.splice(i, 1); return { deletedCount: i >= 0 ? 1 : 0 }; }
  async deleteMany(filtro = {}) { const antes = this.docs.length; this.docs = this.docs.filter((x) => !casa(x, filtro)); return { deletedCount: antes - this.docs.length }; }
  async countDocuments(filtro = {}) { return this.docs.filter((d) => casa(d, filtro)).length; }
  async createIndex() { return "ok"; }
}

export function createMemoryDb() {
  const cols = new Map();
  return { collection: (n) => cols.get(n) ?? (cols.set(n, new Collection()), cols.get(n)), _cols: cols };
}
