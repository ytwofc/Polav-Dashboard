import { Fragment } from "react";

/* Renderizador de Markdown no estilo do Discord (para a pré-visualização). */
const M0 = "\uE000", M1 = "\uE001"; // marcam o valor das variáveis
let chave = 0;
const k = () => ++chave;

const INLINE = [
  [/`([^`\n]+)`/, (m) => <code key={k()}>{m[1]}</code>],
  [/\*\*([\s\S]+?)\*\*/, (m) => <strong key={k()}>{inline(m[1])}</strong>],
  [/__([\s\S]+?)__/, (m) => <u key={k()}>{inline(m[1])}</u>],
  [/(?<![\w*])\*([^*\n]+?)\*(?!\*)/, (m) => <em key={k()}>{inline(m[1])}</em>],
  [/(?<!\w)_([^_\n]+?)_(?!\w)/, (m) => <em key={k()}>{inline(m[1])}</em>],
  [/~~([\s\S]+?)~~/, (m) => <s key={k()}>{inline(m[1])}</s>],
  [/\|\|([\s\S]+?)\|\|/, (m) => <span key={k()} className="spoiler">{inline(m[1])}</span>],
  [/<@&(\d+)>/, () => <span key={k()} className="mention">@cargo</span>],
  [/<@!?(\d+)>/, () => <span key={k()} className="mention">@usuário</span>],
  [/<#(\d+)>/, () => <span key={k()} className="mention"># canal</span>],
  [/<(a?):(\w+):(\d+)>/, (m) => <img key={k()} className="ce" alt={`:${m[2]}:`} title={`:${m[2]}:`} src={`https://cdn.discordapp.com/emojis/${m[3]}.${m[1] ? "gif" : "png"}?size=48`} />],
  [/(https?:\/\/[^\s<]+)/, (m) => <a key={k()} href={m[1]} target="_blank" rel="noreferrer noopener">{m[1]}</a>],
  [new RegExp(`${M0}([^${M1}]*)${M1}`), (m) => <span key={k()} className="vartok">{inline(m[1])}</span>],
];

function inline(texto) {
  const out = [];
  let resto = String(texto ?? "");
  while (resto) {
    let melhor = null;
    for (const [re, fn] of INLINE) {
      const m = re.exec(resto);
      if (m && (!melhor || m.index < melhor.m.index)) melhor = { m, fn };
    }
    if (!melhor) { out.push(resto); break; }
    if (melhor.m.index > 0) out.push(resto.slice(0, melhor.m.index));
    out.push(melhor.fn(melhor.m));
    resto = resto.slice(melhor.m.index + melhor.m[0].length);
  }
  return out.map((x, i) => (typeof x === "string" ? <Fragment key={"t" + i}>{x}</Fragment> : x));
}

export function Markdown({ text }) {
  const linhas = String(text ?? "").split("\n");
  const blocos = [];
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    if (l.startsWith("```")) {
      const cod = []; i++;
      while (i < linhas.length && !linhas[i].startsWith("```")) cod.push(linhas[i++]);
      blocos.push(<pre key={k()}>{cod.join("\n")}</pre>); continue;
    }
    const h = l.match(/^(#{1,3}) (.*)$/);
    if (h) { const T = `h${h[1].length}`; blocos.push(<T key={k()}>{inline(h[2])}</T>); continue; }
    if (l.startsWith("> ")) {
      const q = [l.slice(2)];
      while (linhas[i + 1]?.startsWith("> ")) q.push(linhas[++i].slice(2));
      blocos.push(<blockquote key={k()}>{q.map((x, j) => <div key={j}>{inline(x)}</div>)}</blockquote>); continue;
    }
    const li = l.match(/^[-*] (.*)$/);
    if (li) { blocos.push(<div key={k()}>• {inline(li[1])}</div>); continue; }
    blocos.push(<div key={k()}>{l ? inline(l) : <br />}</div>);
  }
  return <>{blocos}</>;
}

export const markVars = (valor) => `${M0}${valor}${M1}`;
