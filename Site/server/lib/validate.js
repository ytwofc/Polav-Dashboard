import { bad } from "./http.js";

// Valida o valor de uma configuração conforme o tipo declarado no catálogo do bot.
// Retorna: undefined (limpar/usar padrão) | false (nenhum de propósito) | valor normalizado
export function normalizeSetting(def, valor, { channels = [], roles = [] } = {}) {
  if (valor === null || valor === "" || valor === undefined) return undefined;
  if (valor === false && ["category", "channel", "role"].includes(def.type)) return false;

  switch (def.type) {
    case "category": {
      const c = channels.find((x) => x.id === valor && x.type === 4);
      if (!c) throw bad(`“${def.label}”: escolha uma categoria deste servidor.`);
      return valor;
    }
    case "channel": {
      const c = channels.find((x) => x.id === valor && [0, 5].includes(x.type));
      if (!c) throw bad(`“${def.label}”: escolha um canal de texto deste servidor.`);
      return valor;
    }
    case "role": {
      if (!roles.some((r) => r.id === valor && r.id !== r.guildId)) throw bad(`“${def.label}”: escolha um cargo deste servidor.`);
      return valor;
    }
    case "pattern": {
      const t = String(valor);
      if (t.length > 100) throw bad(`“${def.label}”: no máximo 100 caracteres.`);
      const permitidas = new Set((def.vars ?? []).map((v) => v.toLowerCase()));
      for (const [, nome] of t.matchAll(/%([a-z][a-z0-9_]*)%/gi)) {
        if (!permitidas.has(nome.toLowerCase())) throw bad(`“${def.label}”: a variável %${nome}% não existe aqui. Use: ${[...permitidas].map((v) => `%${v}%`).join(", ")}.`);
      }
      return t;
    }
    case "number": {
      const n = Number(valor);
      if (!Number.isInteger(n) || n < (def.min ?? 0) || n > (def.max ?? 1e9)) throw bad(`“${def.label}”: informe um número inteiro entre ${def.min ?? 0} e ${def.max}.`);
      return n;
    }
    case "boolean": return !!valor;
    case "text": {
      const t = String(valor).trim();
      if (t.length > (def.maxLength ?? 200)) throw bad(`“${def.label}”: no máximo ${def.maxLength ?? 200} caracteres.`);
      return t;
    }
    default: throw bad(`Tipo de configuração desconhecido: ${def.type}`);
  }
}
