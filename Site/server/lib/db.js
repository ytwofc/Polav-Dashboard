import { cfg } from "./config.js";
import { createMemoryDb } from "./memdb.js";

/* Acesso ao MongoDB (mesmo banco do bot). Conexão reaproveitada entre execuções (serverless). */
export const COL = {
  guilds: "dash_guilds", messages: "dash_messages", panels: "dash_panels", jobs: "dash_jobs",
  audit: "dash_audit", bot: "dash_bot", registry: "dash_registry", items: "lojaitems",
};

let dbPromise = globalThis.__polavDb ?? null;
let ObjectIdCls = null;
export const setDb = (db) => { dbPromise = Promise.resolve(db); globalThis.__polavDb = dbPromise; }; // testes

export async function getDb() {
  if (dbPromise) return dbPromise;
  if (process.env.DASH_MEMORY_DB) return setDbReturn(createMemoryDb());
  const c = cfg();
  if (!c.mongoUri) throw new Error("MONGO_URI não configurado.");
  dbPromise = (async () => {
    const { MongoClient, ObjectId } = await import("mongodb");
    ObjectIdCls = ObjectId;
    const client = new MongoClient(c.mongoUri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    await client.connect();
    return c.mongoDb ? client.db(c.mongoDb) : client.db();
  })().catch((e) => { dbPromise = null; globalThis.__polavDb = null; throw e; });
  globalThis.__polavDb = dbPromise;
  return dbPromise;
}
function setDbReturn(db) { setDb(db); return dbPromise; }

export const col = async (nome) => (await getDb()).collection(nome);

// _id de produtos: ObjectId de verdade no MongoDB; string no banco de memória (testes)
export const toOid = (s) => (ObjectIdCls ? new ObjectIdCls(String(s)) : String(s));
export const newOid = () => (ObjectIdCls ? new ObjectIdCls() : [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join(""));
export const isOid = (s) => /^[0-9a-f]{24}$/i.test(String(s));
