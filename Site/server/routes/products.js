import { isValidEmoji } from "../../shared/core.js";
import { cfg } from "../lib/config.js";
import { col, COL, isOid, newOid, toOid } from "../lib/db.js";
import { logAudit } from "../lib/audit.js";
import { requireGuild } from "../lib/guard.js";
import { bad, notFound } from "../lib/http.js";

/* Kits e itens do Kit Personalizado (mesma coleção do bot: "lojaitems").
   As regras abaixo ESPELHAM Services/loja.js do bot (limites, duplicidade, preço em centavos). */
const LIMITE_KITS = 25, MAX_LOTES = 9999, PRECO_MAX = 100000, IMG_MAX = 3 * 1024 * 1024;
const EMOJI_PADRAO = { kits: "🧰", personalizado: "📦" };
const TIPOS_IMG = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

const normalizar = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const chaveDe = (cat, nome, tipo, qtd) => (cat === "kits" ? normalizar(nome) : `${normalizar(nome)}|${tipo}|${qtd}`);

function precoParaCentavos(v) {
  const t = String(v).replace(/R\$/gi, "").replace(/\s/g, "");
  if (!/^\d{1,5}([.,]\d{1,2})?$/.test(t)) throw bad("Preço inválido. Use algo como 5, 5,50 ou 0.50.");
  const c = Math.round(parseFloat(t.replace(",", ".")) * 100);
  if (c < 1 || c > PRECO_MAX) throw bad("O preço precisa ficar entre R$ 0,01 e R$ 1.000,00.");
  return c;
}

function lerImagem(dataUrl) {
  const m = String(dataUrl).match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw bad("Imagem inválida (use PNG, JPG, WEBP ou GIF).");
  const buffer = Buffer.from(m[2], "base64");
  if (buffer.length > IMG_MAX) throw bad("A imagem passa de 3 MB.");
  return { buffer, tipo: m[1] };
}

// imagem: Binary (MongoDB real) ou Uint8Array (banco de memória)
const bytes = (raw) => (!raw ? null : ArrayBuffer.isView(raw) ? Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength) : raw.buffer ? Buffer.from(raw.buffer) : null);
const publico = ({ imagem, ...d }) => ({ ...d, _id: String(d._id), hasImage: (bytes(imagem)?.length ?? 0) > 0, imagem: undefined });

async function exigirLoja(ctx) {
  const gid = ctx.params.id;
  await requireGuild(ctx, gid);
  if (!cfg().shopGuildId || cfg().shopGuildId !== gid) throw notFound("A loja de kits não está habilitada para este servidor.");
  return gid;
}

function campos(corpo, categoria, atual = {}) {
  const nome = String(corpo.nome ?? atual.nome ?? "").replace(/\s+/g, " ").trim();
  if (nome.length < 2 || nome.length > 50) throw bad("O nome precisa ter entre 2 e 50 caracteres.");
  const out = { nome, precoCentavos: corpo.preco !== undefined ? precoParaCentavos(corpo.preco) : atual.precoCentavos };
  if (!out.precoCentavos) throw bad("Informe o preço.");
  const emoji = corpo.emoji !== undefined ? String(corpo.emoji).trim() : atual.emoji;
  if (emoji && !isValidEmoji(emoji)) throw bad("Emoji inválido. Use um emoji ou um emoji personalizado do servidor.");
  out.emoji = emoji || EMOJI_PADRAO[categoria];
  if (categoria === "personalizado") {
    out.tipo = corpo.tipo ?? atual.tipo;
    out.quantidade = Number(corpo.quantidade ?? atual.quantidade);
    if (!["pack", "unidade"].includes(out.tipo)) throw bad("Escolha o tipo: Pack ou Unidade.");
    if (!Number.isInteger(out.quantidade) || out.quantidade < 1 || out.quantidade > MAX_LOTES) throw bad(`A quantidade precisa ser de 1 a ${MAX_LOTES}.`);
  } else if (corpo.obs !== undefined) out.obs = String(corpo.obs).slice(0, 30) || undefined;
  return out;
}

export const productRoutes = [
  ["GET", "/guilds/:id/products", async (ctx) => {
    await exigirLoja(ctx);
    const categoria = ["kits", "personalizado"].includes(ctx.query.categoria) ? ctx.query.categoria : "kits";
    const itens = await (await col(COL.items)).find({ categoria }).toArray();
    itens.sort((a, b) => a.precoCentavos - b.precoCentavos || a.nome.localeCompare(b.nome, "pt-BR"));
    return ctx.json(200, { items: itens.map(publico), limit: categoria === "kits" ? LIMITE_KITS : null });
  }],

  ["POST", "/guilds/:id/products", async (ctx) => {
    const gid = await exigirLoja(ctx);
    const corpo = ctx.body ?? {};
    const categoria = corpo.categoria;
    if (!["kits", "personalizado"].includes(categoria)) throw bad("Categoria inválida.");
    const c = campos(corpo, categoria);
    const items = await col(COL.items);

    if (categoria === "kits" && (await items.countDocuments({ categoria: "kits" })) >= LIMITE_KITS) throw bad(`Limite de ${LIMITE_KITS} kits atingido (limite dos menus do Discord).`);
    const chave = chaveDe(categoria, c.nome, c.tipo, c.quantidade);
    if (await items.findOne({ categoria, chave })) throw bad("Já existe um item com esse nome" + (categoria === "personalizado" ? ", tipo e quantidade." : "."));

    const doc = { _id: newOid(), categoria, chave, ...c, ativo: true, criadoPor: ctx.user.id, createdAt: new Date(), updatedAt: new Date(), __v: 0 };
    if (categoria === "kits") {
      if (corpo.imagemData) { const i = lerImagem(corpo.imagemData); doc.imagem = i.buffer; doc.imagemTipo = i.tipo; }
      else if (corpo.imagemUrl) { if (!/^https?:\/\//.test(corpo.imagemUrl)) throw bad("URL da imagem inválida."); doc.imagemUrl = corpo.imagemUrl; }
    }
    await items.insertOne(doc);
    await logAudit(ctx, gid, "product.create", c.nome, categoria);
    return ctx.json(201, { item: publico(doc) });
  }],

  ["PATCH", "/guilds/:id/products/:pid", async (ctx) => {
    const gid = await exigirLoja(ctx);
    if (!isOid(ctx.params.pid)) throw notFound("Item não encontrado.");
    const items = await col(COL.items);
    const atual = await items.findOne({ _id: toOid(ctx.params.pid) });
    if (!atual) throw notFound("Item não encontrado.");
    const corpo = ctx.body ?? {};

    const set = { updatedAt: new Date() };
    if (typeof corpo.ativo === "boolean") set.ativo = corpo.ativo;
    if (["nome", "preco", "emoji", "tipo", "quantidade", "obs"].some((k) => corpo[k] !== undefined)) {
      const c = campos(corpo, atual.categoria, atual);
      const chave = chaveDe(atual.categoria, c.nome, c.tipo, c.quantidade);
      const dup = await items.findOne({ categoria: atual.categoria, chave });
      if (dup && String(dup._id) !== String(atual._id)) throw bad("Já existe um item com esses dados.");
      Object.assign(set, c, { chave });
    }
    if (atual.categoria === "kits") {
      if (corpo.imagemData) { const i = lerImagem(corpo.imagemData); set.imagem = i.buffer; set.imagemTipo = i.tipo; set.imagemUrl = undefined; }
      if (corpo.removerImagem) { set.imagem = undefined; set.imagemTipo = undefined; set.imagemUrl = undefined; }
    }
    const limpo = Object.fromEntries(Object.entries(set).filter(([, v]) => v !== undefined));
    const unset = Object.fromEntries(Object.entries(set).filter(([, v]) => v === undefined).map(([k]) => [k, ""]));
    await items.updateOne({ _id: atual._id }, { $set: limpo, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
    await logAudit(ctx, gid, "product.update", atual.nome, Object.keys(corpo).filter((k) => k !== "imagemData").join(", "));
    return ctx.json(200, { item: publico(await items.findOne({ _id: atual._id })) });
  }],

  ["DELETE", "/guilds/:id/products/:pid", async (ctx) => {
    const gid = await exigirLoja(ctx);
    if (!isOid(ctx.params.pid)) throw notFound("Item não encontrado.");
    const items = await col(COL.items);
    const atual = await items.findOne({ _id: toOid(ctx.params.pid) });
    if (!atual) throw notFound("Item não encontrado.");
    await items.deleteOne({ _id: atual._id });
    await logAudit(ctx, gid, "product.delete", atual.nome, atual.categoria);
    return ctx.json(200, { ok: true });
  }],

  // pré-visualização da imagem salva no banco
  ["GET", "/guilds/:id/products/:pid/image", async (ctx) => {
    await exigirLoja(ctx);
    if (!isOid(ctx.params.pid)) throw notFound();
    const d = await (await col(COL.items)).findOne({ _id: toOid(ctx.params.pid) });
    const buf = bytes(d?.imagem);
    if (!buf?.length) throw notFound("Sem imagem.");
    return ctx.send(200, buf, d.imagemTipo && TIPOS_IMG[d.imagemTipo] ? d.imagemTipo : "image/png", { "Cache-Control": "private, max-age=60" });
  }],
];
