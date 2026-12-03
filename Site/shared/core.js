/* ═════════════════════════════════════════════════════════════════════
   POLAV • NÚCLEO DE TEMPLATES DE MENSAGEM
   ─────────────────────────────────────────────────────────────────────
   Arquivo ÚNICO e sem dependências, copiado para:
     • bot  → src/Dashboard/core.js
     • site → src/shared/core.js  (e usado pela API e pela pré-visualização)
   Não edite as cópias separadamente (use `npm run sync:core` no site).

   Um "template" é o formato que o Dashboard edita e o bot salva/lê:
   {
     content: "texto",
     embeds:  [{ title, description, url, color:"#567eF2", timestamp:true,
                 author:{name,iconUrl,url}, thumbnail:"url", image:"url",
                 footer:{text,iconUrl}, fields:[{name,value,inline}] }],
     rows:    [{ components:[ Button | Select ] }]
   }
   Button: { kind:"button", ref, style, label, emoji, url, disabled }
   Select: { kind:"string_select"|"user_select"|..., ref, placeholder,
             minValues, maxValues, disabled, options:[{value,label,description,emoji,default}] }

   `ref` é o customId REAL usado pelo bot. Ele (e o `value` das opções) é
   TRAVADO: vem sempre do padrão do bot, então mudar textos, emojis, cores e
   ordem nunca quebra a lógica das interações.
   ═════════════════════════════════════════════════════════════════════ */

export const LIMITS = {
  content: 2000,
  embeds: 10,
  embedTotal: 6000,
  title: 256,
  description: 4096,
  fields: 25,
  fieldName: 256,
  fieldValue: 1024,
  footer: 2048,
  author: 256,
  rows: 5,
  perRow: 5,
  label: 80,
  placeholder: 150,
  options: 25,
  optionLabel: 100,
  optionDescription: 100,
  optionValue: 100,
  customId: 100,
};

export const BUTTON_STYLES = { primary: 1, secondary: 2, success: 3, danger: 4, link: 5 };
export const SELECT_KINDS = {
  string_select: 3,
  user_select: 5,
  role_select: 6,
  mentionable_select: 7,
  channel_select: 8,
};

/* ─────────────────────────────
   VARIÁVEIS  (%nome%)
───────────────────────────── */
const VAR_RE = /%([a-z][a-z0-9_]*)%/gi;

// Substitui %var% pelos valores informados; variáveis desconhecidas ficam como estão.
export function applyVars(texto, vars = {}) {
  if (typeof texto !== "string" || !texto.includes("%")) return texto;
  return texto.replace(VAR_RE, (inteiro, nome) => {
    const chave = nome.toLowerCase();
    return Object.prototype.hasOwnProperty.call(vars, chave) && vars[chave] != null
      ? String(vars[chave])
      : inteiro;
  });
}

export const listVars = (texto) =>
  typeof texto === "string" ? [...texto.matchAll(VAR_RE)].map((m) => m[1].toLowerCase()) : [];

// Aplica variáveis em TODAS as strings de um objeto (profundo)
export function deepVars(valor, vars) {
  if (typeof valor === "string") return applyVars(valor, vars);
  if (Array.isArray(valor)) return valor.map((v) => deepVars(v, vars));
  if (valor && typeof valor === "object") {
    const saida = {};
    for (const [k, v] of Object.entries(valor)) saida[k] = deepVars(v, vars);
    return saida;
  }
  return valor;
}

// Nome de canal a partir de um padrão: minúsculas só quando o Discord exige (canais de texto)
export function renderChannelName(padrao, vars = {}, { fallback = "ticket" } = {}) {
  // variáveis desconhecidas somem ANTES de substituir (o valor de uma variável nunca é "re-interpretado")
  const semDesconhecidas = String(padrao ?? "").replace(VAR_RE, (inteiro, nome) =>
    Object.prototype.hasOwnProperty.call(vars, nome.toLowerCase()) && vars[nome.toLowerCase()] != null ? inteiro : ""
  );
  const bruto = applyVars(semDesconhecidas, vars).replace(/[\r\n\t]+/g, " ").trim();
  const nome = bruto.slice(0, 100);
  return nome.length >= 1 ? nome : fallback;
}

/* ─────────────────────────────
   EMOJI / COR
───────────────────────────── */
const CUSTOM_EMOJI = /^<(a?):([A-Za-z0-9_]{2,32}):(\d{17,20})>$/;

// "🧰" | "<:nome:123>" | "<a:nome:123>" → objeto da API (ou undefined)
export function emojiToApi(emoji) {
  if (!emoji || typeof emoji !== "string") return undefined;
  const texto = emoji.trim();
  const custom = texto.match(CUSTOM_EMOJI);
  if (custom) return { id: custom[3], name: custom[2], animated: custom[1] === "a" };
  return { name: texto };
}

export const isValidEmoji = (emoji) => {
  if (!emoji) return true;
  const t = String(emoji).trim();
  if (CUSTOM_EMOJI.test(t)) return true;
  try {
    const partes = [...new Intl.Segmenter("pt-BR", { granularity: "grapheme" }).segment(t)];
    return (
      partes.length === 1 &&
      /\p{Extended_Pictographic}|\p{Regional_Indicator}|^[0-9#*]\uFE0F?\u20E3$/u.test(t)
    );
  } catch {
    return t.length <= 8;
  }
};

export function hexToInt(cor) {
  if (typeof cor === "number") return cor;
  const m = String(cor ?? "").trim().match(/^#?([0-9a-f]{6})$/i);
  return m ? parseInt(m[1], 16) : undefined;
}

const isUrl = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === "http:" || x.protocol === "https:";
  } catch {
    return false;
  }
};

/* ─────────────────────────────
   TRAVAS: o que vem do padrão do bot não pode ser alterado
───────────────────────────── */
function indexarComponentes(tpl) {
  const mapa = new Map();
  for (const row of tpl?.rows ?? []) {
    for (const c of row.components ?? []) if (c.ref) mapa.set(c.ref, c);
  }
  return mapa;
}

/**
 * Pega o template editado no Dashboard e devolve uma versão SEGURA:
 *  - `ref` (customId) e `value` das opções vêm sempre do padrão
 *  - componentes com `ref` desconhecido são descartados
 *  - só botões de link (sem ref) podem ser adicionados
 *  - o tipo (kind) de cada componente não muda
 */
export function sanitizeTemplate(padrao, editado) {
  const base = padrao ?? {};
  const novo = editado ?? {};
  const defs = indexarComponentes(base);
  const usados = new Set();

  const rows = [];
  for (const row of Array.isArray(novo.rows) ? novo.rows : []) {
    const componentes = [];
    for (const c of Array.isArray(row?.components) ? row.components : []) {
      if (!c || typeof c !== "object") continue;

      // botão de link adicionado pelo usuário (não tem lógica no bot)
      if (!c.ref) {
        if (c.kind === "button" && c.style === "link") {
          componentes.push({
            kind: "button",
            style: "link",
            label: c.label ?? "",
            emoji: c.emoji ?? "",
            url: c.url ?? "",
            disabled: !!c.disabled,
          });
        }
        continue;
      }

      const def = defs.get(c.ref);
      if (!def || usados.has(c.ref)) continue; // ref inventado ou repetido
      usados.add(c.ref);

      if (def.kind === "button") {
        componentes.push({
          kind: "button",
          ref: def.ref,
          style: c.style && c.style !== "link" && BUTTON_STYLES[c.style] ? c.style : def.style,
          label: c.label ?? "",
          emoji: c.emoji ?? "",
          disabled: !!c.disabled,
          ...(def.style === "link" ? { style: "link", url: c.url ?? def.url } : {}),
        });
      } else {
        const valores = new Map((def.options ?? []).map((o) => [o.value, o]));
        const opcoes = [];
        for (const o of Array.isArray(c.options) ? c.options : []) {
          if (valores.has(o?.value)) {
            opcoes.push({
              value: o.value,
              label: o.label ?? "",
              description: o.description ?? "",
              emoji: o.emoji ?? "",
              default: !!o.default,
            });
            valores.delete(o.value);
          }
        }
        componentes.push({
          kind: def.kind,
          ref: def.ref,
          placeholder: c.placeholder ?? "",
          minValues: Number.isInteger(c.minValues) ? c.minValues : def.minValues ?? 1,
          maxValues: Number.isInteger(c.maxValues) ? c.maxValues : def.maxValues ?? 1,
          disabled: !!c.disabled,
          ...(def.kind === "string_select" ? { options: opcoes } : {}),
        });
      }
    }
    if (componentes.length) rows.push({ components: componentes });
  }

  return {
    content: typeof novo.content === "string" ? novo.content : "",
    embeds: Array.isArray(novo.embeds) ? novo.embeds : [],
    rows,
  };
}

/* ─────────────────────────────
   VALIDAÇÃO (limites reais do Discord)
───────────────────────────── */
export function validateTemplate(tpl, padrao) {
  const erros = [];
  const add = (caminho, mensagem) => erros.push({ path: caminho, message: mensagem });
  const t = tpl ?? {};

  if (typeof t.content !== "string" && t.content != null) add("content", "Conteúdo inválido.");
  if ((t.content ?? "").length > LIMITS.content) {
    add("content", `Máximo de ${LIMITS.content} caracteres.`);
  }

  const embeds = t.embeds ?? [];
  if (!Array.isArray(embeds)) add("embeds", "Embeds inválidas.");
  else {
    if (embeds.length > LIMITS.embeds) add("embeds", `Máximo de ${LIMITS.embeds} embeds.`);
    let total = 0;

    embeds.forEach((e, i) => {
      const p = `embeds.${i}`;
      const len = (s) => (typeof s === "string" ? s.length : 0);

      if (len(e.title) > LIMITS.title) add(`${p}.title`, `Título: máx. ${LIMITS.title}.`);
      if (len(e.description) > LIMITS.description) {
        add(`${p}.description`, `Descrição: máx. ${LIMITS.description}.`);
      }
      if (len(e.footer?.text) > LIMITS.footer) add(`${p}.footer.text`, `Rodapé: máx. ${LIMITS.footer}.`);
      if (len(e.author?.name) > LIMITS.author) add(`${p}.author.name`, `Autor: máx. ${LIMITS.author}.`);
      if (e.color && hexToInt(e.color) === undefined) add(`${p}.color`, "Cor inválida (use #RRGGBB).");

      for (const [campo, valor] of [
        ["url", e.url],
        ["thumbnail", e.thumbnail],
        ["image", e.image],
        ["author.iconUrl", e.author?.iconUrl],
        ["author.url", e.author?.url],
        ["footer.iconUrl", e.footer?.iconUrl],
      ]) {
        // variáveis (%user_avatar%) são aceitas: viram URL na hora do envio
        if (valor && !/%[a-z_]+%/i.test(valor) && !isUrl(valor)) {
          add(`${p}.${campo}`, "URL inválida (use http:// ou https://).");
        }
      }

      const campos = e.fields ?? [];
      if (campos.length > LIMITS.fields) add(`${p}.fields`, `Máximo de ${LIMITS.fields} campos.`);
      campos.forEach((f, j) => {
        if (!f.name?.trim()) add(`${p}.fields.${j}.name`, "Nome do campo é obrigatório.");
        if (!f.value?.trim()) add(`${p}.fields.${j}.value`, "Valor do campo é obrigatório.");
        if (len(f.name) > LIMITS.fieldName) add(`${p}.fields.${j}.name`, `Máx. ${LIMITS.fieldName}.`);
        if (len(f.value) > LIMITS.fieldValue) add(`${p}.fields.${j}.value`, `Máx. ${LIMITS.fieldValue}.`);
      });

      total +=
        len(e.title) + len(e.description) + len(e.footer?.text) + len(e.author?.name) +
        campos.reduce((s, f) => s + len(f.name) + len(f.value), 0);
    });

    if (total > LIMITS.embedTotal) {
      add("embeds", `As embeds somam ${total} caracteres (máx. ${LIMITS.embedTotal}).`);
    }
  }

  const rows = t.rows ?? [];
  if (rows.length > LIMITS.rows) add("rows", `Máximo de ${LIMITS.rows} linhas de componentes.`);
  const defs = padrao ? indexarComponentes(padrao) : null;

  rows.forEach((row, i) => {
    const comps = row.components ?? [];
    const temSelect = comps.some((c) => c.kind !== "button");
    if (temSelect && comps.length > 1) add(`rows.${i}`, "Um menu de seleção ocupa a linha inteira.");
    if (comps.length > LIMITS.perRow) add(`rows.${i}`, `Máximo de ${LIMITS.perRow} botões por linha.`);

    comps.forEach((c, j) => {
      const p = `rows.${i}.components.${j}`;
      if (defs && c.ref && !defs.has(c.ref)) add(`${p}.ref`, "Componente desconhecido.");

      if (c.kind === "button") {
        if (c.style === "link") {
          if (!c.url || !isUrl(c.url)) add(`${p}.url`, "Botão de link precisa de uma URL válida.");
        } else if (!BUTTON_STYLES[c.style]) add(`${p}.style`, "Estilo inválido.");
        if (!c.label?.trim() && !c.emoji) add(`${p}.label`, "O botão precisa de texto ou emoji.");
        if ((c.label ?? "").length > LIMITS.label) add(`${p}.label`, `Máx. ${LIMITS.label}.`);
        if (c.emoji && !isValidEmoji(c.emoji)) add(`${p}.emoji`, "Emoji inválido.");
      } else if (SELECT_KINDS[c.kind]) {
        if ((c.placeholder ?? "").length > LIMITS.placeholder) {
          add(`${p}.placeholder`, `Máx. ${LIMITS.placeholder}.`);
        }
        const max = c.maxValues ?? 1;
        const min = c.minValues ?? 1;
        if (min < 0 || min > 25) add(`${p}.minValues`, "Mínimo deve ficar entre 0 e 25.");
        if (max < 1 || max > 25) add(`${p}.maxValues`, "Máximo deve ficar entre 1 e 25.");
        if (min > max) add(`${p}.minValues`, "O mínimo não pode ser maior que o máximo.");

        if (c.kind === "string_select") {
          const ops = c.options ?? [];
          if (ops.length < 1) add(`${p}.options`, "O menu precisa de pelo menos 1 opção.");
          if (ops.length > LIMITS.options) add(`${p}.options`, `Máximo de ${LIMITS.options} opções.`);
          if (max > ops.length && ops.length > 0) add(`${p}.maxValues`, "O máximo não pode passar do nº de opções.");
          ops.forEach((o, k) => {
            if (!o.label?.trim()) add(`${p}.options.${k}.label`, "Texto da opção é obrigatório.");
            if ((o.label ?? "").length > LIMITS.optionLabel) add(`${p}.options.${k}.label`, `Máx. ${LIMITS.optionLabel}.`);
            if ((o.description ?? "").length > LIMITS.optionDescription) add(`${p}.options.${k}.description`, `Máx. ${LIMITS.optionDescription}.`);
            if (o.emoji && !isValidEmoji(o.emoji)) add(`${p}.options.${k}.emoji`, "Emoji inválido.");
          });
        }
      } else {
        add(`${p}.kind`, "Tipo de componente inválido.");
      }
    });
  });

  const vazio =
    !(t.content ?? "").trim() &&
    !embeds.some((e) => e.title || e.description || e.image || e.fields?.length || e.author?.name || e.footer?.text) &&
    !rows.length;
  if (vazio) add("", "A mensagem está vazia: adicione texto, embed ou componentes.");

  return { ok: erros.length === 0, errors: erros };
}

/* ─────────────────────────────
   TEMPLATE → PAYLOAD DO DISCORD (JSON cru da API)
───────────────────────────── */
const limparVazio = (obj) => {
  for (const k of Object.keys(obj)) if (obj[k] === undefined || obj[k] === "") delete obj[k];
  return obj;
};

export function embedToApi(e, vars = {}) {
  const x = deepVars(e, vars);
  const out = limparVazio({
    title: x.title || undefined,
    description: x.description || undefined,
    url: x.url || undefined,
    color: hexToInt(x.color),
    timestamp: x.timestamp ? new Date().toISOString() : undefined,
    author: x.author?.name
      ? limparVazio({ name: x.author.name, icon_url: x.author.iconUrl, url: x.author.url })
      : undefined,
    thumbnail: x.thumbnail ? { url: x.thumbnail } : undefined,
    image: x.image ? { url: x.image } : undefined,
    footer: x.footer?.text
      ? limparVazio({ text: x.footer.text, icon_url: x.footer.iconUrl })
      : undefined,
    fields: (x.fields ?? [])
      .filter((f) => f.name && f.value)
      .map((f) => ({ name: f.name, value: f.value, inline: !!f.inline })),
  });
  if (!out.fields?.length) delete out.fields;
  return out;
}

export function componentToApi(c, vars = {}) {
  const x = deepVars(c, vars);

  if (x.kind === "button") {
    const link = x.style === "link";
    return limparVazio({
      type: 2,
      style: BUTTON_STYLES[x.style] ?? 2,
      label: x.label || undefined,
      emoji: emojiToApi(x.emoji),
      ...(link ? { url: x.url } : { custom_id: String(x.ref).slice(0, LIMITS.customId) }),
      disabled: x.disabled ? true : undefined,
    });
  }

  const base = limparVazio({
    type: SELECT_KINDS[x.kind],
    custom_id: String(x.ref).slice(0, LIMITS.customId),
    placeholder: x.placeholder || undefined,
    min_values: x.minValues,
    max_values: x.maxValues,
    disabled: x.disabled ? true : undefined,
  });

  if (x.kind === "string_select") {
    base.options = (x.options ?? []).map((o) =>
      limparVazio({
        label: o.label,
        value: o.value,
        description: o.description || undefined,
        emoji: emojiToApi(o.emoji),
        default: o.default ? true : undefined,
      })
    );
  }
  return base;
}

export function templateToPayload(tpl, vars = {}) {
  const payload = {};
  const content = applyVars(tpl.content ?? "", vars);
  if (content.trim()) payload.content = content;

  const embeds = (tpl.embeds ?? []).map((e) => embedToApi(e, vars)).filter((e) => Object.keys(e).length);
  if (embeds.length) payload.embeds = embeds;

  const components = (tpl.rows ?? [])
    .map((row) => ({ type: 1, components: (row.components ?? []).map((c) => componentToApi(c, vars)) }))
    .filter((r) => r.components.length);
  if (components.length) payload.components = components;

  return payload;
}

/* ─────────────────────────────
   UTILIDADES (editor / diff)
───────────────────────────── */
export const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

export function templatesEqual(a, b) {
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
}

function normalize(t) {
  const x = clone(t ?? {});
  x.content ??= "";
  x.embeds ??= [];
  x.rows ??= [];
  return x;
}

// Lista resumida do que mudou (para o histórico)
export function summarizeChanges(antes, depois) {
  const a = normalize(antes);
  const d = normalize(depois);
  const mudancas = [];
  if (a.content !== d.content) mudancas.push("texto da mensagem");
  const n = Math.max(a.embeds.length, d.embeds.length);
  for (let i = 0; i < n; i++) {
    const ea = a.embeds[i];
    const ed = d.embeds[i];
    if (!ea || !ed) {
      mudancas.push(ea ? `embed ${i + 1} removida` : `embed ${i + 1} adicionada`);
      continue;
    }
    for (const campo of ["title", "description", "color", "thumbnail", "image", "timestamp"]) {
      if ((ea[campo] ?? "") !== (ed[campo] ?? "")) mudancas.push(`embed ${i + 1}: ${campo}`);
    }
    if (JSON.stringify(ea.footer) !== JSON.stringify(ed.footer)) mudancas.push(`embed ${i + 1}: rodapé`);
    if (JSON.stringify(ea.author) !== JSON.stringify(ed.author)) mudancas.push(`embed ${i + 1}: autor`);
    if (JSON.stringify(ea.fields) !== JSON.stringify(ed.fields)) mudancas.push(`embed ${i + 1}: campos`);
  }
  if (JSON.stringify(a.rows) !== JSON.stringify(d.rows)) mudancas.push("botões/menus");
  return mudancas;
}
