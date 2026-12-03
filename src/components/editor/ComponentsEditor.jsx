import { LuArrowDown, LuArrowUp, LuLink, LuLock, LuPlus, LuTrash2 } from "react-icons/lu";
import { move, removeAt, setIn } from "../../lib/immutable.js";
import { Badge, Button } from "../ui/ui.jsx";
import { EmojiInput, Field, Toggle, VarChips, VarInput } from "./controls.jsx";

const ESTILOS = [["primary", "Azul (principal)"], ["secondary", "Cinza"], ["success", "Verde"], ["danger", "Vermelho"]];
const NOME_KIND = { string_select: "Menu de seleção", user_select: "Seleção de usuário", role_select: "Seleção de cargo", channel_select: "Seleção de canal", mentionable_select: "Seleção de menção" };

function ButtonEditor({ c, path, set, errors, linkOnly }) {
  const e = (k) => errors[`${path}.${k}`];
  const travado = !!c.ref;
  return (
    <div className="col">
      <div className="two">
        <Field label="Texto do botão" error={e("label")}><VarInput value={c.label} maxLength={80} error={e("label")} onChange={(v) => set(`${path}.label`, v)} /></Field>
        <Field label="Emoji" error={e("emoji")}><EmojiInput value={c.emoji} error={e("emoji")} onChange={(v) => set(`${path}.emoji`, v)} /></Field>
      </div>
      {c.style === "link" ? (
        <Field label="Endereço (URL)" error={e("url")} hint={travado ? "Botão de link do bot." : undefined}><VarInput value={c.url} error={e("url")} placeholder="https://…" onChange={(v) => set(`${path}.url`, v)} /></Field>
      ) : (
        <Field label="Cor do botão">
          <div className="row wrap">{ESTILOS.map(([id, nome]) => <button key={id} type="button" className={`dc-btn ${id}`} style={{ outline: c.style === id ? "2px solid var(--diamond)" : "none", cursor: "pointer" }} onClick={() => set(`${path}.style`, id)}>{nome}</button>)}</div>
        </Field>
      )}
      <Toggle label="Desativado (botão cinza, sem clique)" on={c.disabled} onChange={(v) => set(`${path}.disabled`, v)} />
    </div>
  );
}

function SelectEditor({ c, path, set, errors, defComp }) {
  const e = (k) => errors[`${path}.${k}`];
  const opts = c.options ?? [];
  const ausentes = (defComp?.options ?? []).filter((o) => !opts.some((x) => x.value === o.value));
  const setOpts = (novo) => set(`${path}.options`, novo);
  return (
    <div className="col">
      <Field label="Texto do menu (placeholder)" error={e("placeholder")}><VarInput value={c.placeholder} maxLength={150} error={e("placeholder")} onChange={(v) => set(`${path}.placeholder`, v)} /></Field>
      <div className="three">
        <Field label="Mínimo de escolhas" error={e("minValues")}><input className="input" type="number" min={0} max={25} value={c.minValues ?? 1} onChange={(x) => set(`${path}.minValues`, Number(x.target.value))} /></Field>
        <Field label="Máximo de escolhas" error={e("maxValues")}><input className="input" type="number" min={1} max={25} value={c.maxValues ?? 1} onChange={(x) => set(`${path}.maxValues`, Number(x.target.value))} /></Field>
        <Field label=" "><Toggle label="Desativado" on={c.disabled} onChange={(v) => set(`${path}.disabled`, v)} /></Field>
      </div>
      {c.kind === "string_select" && (
        <div className="col">
          <div className="label">Opções do menu ({opts.length}) <span className="faint small">— o código de cada opção é fixo; mude textos, emojis e ordem</span></div>
          {e("options") && <span className="err-msg">{e("options")}</span>}
          {opts.map((o, i) => (
            <div key={o.value} className="item-card">
              <div className="item-head"><span className="lock"><LuLock size={11} /> {o.value}</span><span className="grow" />
                <button className="iconbtn" disabled={i === 0} aria-label="Subir" onClick={() => setOpts(move(opts, i, -1))}><LuArrowUp size={14} /></button>
                <button className="iconbtn" disabled={i === opts.length - 1} aria-label="Descer" onClick={() => setOpts(move(opts, i, 1))}><LuArrowDown size={14} /></button>
                <button className="iconbtn bad" disabled={opts.length <= 1} aria-label="Ocultar opção" title="Ocultar esta opção do menu" onClick={() => setOpts(removeAt(opts, i))}><LuTrash2 size={14} /></button></div>
              <div className="two">
                <Field label="Texto" error={e(`options.${i}.label`)}><VarInput value={o.label} maxLength={100} error={e(`options.${i}.label`)} onChange={(v) => set(`${path}.options.${i}.label`, v)} /></Field>
                <Field label="Emoji" error={e(`options.${i}.emoji`)}><EmojiInput value={o.emoji} error={e(`options.${i}.emoji`)} onChange={(v) => set(`${path}.options.${i}.emoji`, v)} /></Field>
              </div>
              <Field label="Descrição (opcional)" error={e(`options.${i}.description`)}><VarInput value={o.description} maxLength={100} onChange={(v) => set(`${path}.options.${i}.description`, v)} /></Field>
            </div>
          ))}
          {!!ausentes.length && <div className="row wrap"><span className="small faint">Opções ocultas:</span>{ausentes.map((o) => <Button key={o.value} size="sm" variant="ghost" onClick={() => setOpts([...opts, { ...o }])}><LuPlus size={13} /> {o.label}</Button>)}</div>}
        </div>
      )}
    </div>
  );
}

export function ComponentsEditor({ rows, onChange, errors, defRows, vars }) {
  const set = (caminho, v) => onChange({ rows: setIn({ rows }, `rows.${caminho}`, v).rows });
  const defMap = new Map((defRows ?? []).flatMap((r) => r.components).filter((c) => c.ref).map((c) => [c.ref, c]));
  const todos = (rows ?? []).flatMap((r) => r.components);

  const addLink = () => {
    const novo = { kind: "button", style: "link", label: "Abrir", emoji: "", url: "https://", disabled: false };
    const i = rows.findIndex((r) => r.components.length < 5 && r.components.every((c) => c.kind === "button"));
    onChange({ rows: i >= 0 ? setIn({ rows }, `rows.${i}.components.${rows[i].components.length}`, novo).rows : [...rows, { components: [novo] }] });
  };

  return (
    <div className="col">
      <VarChips vars={vars} />
      {!rows.length && <div className="faint small">Esta mensagem não tem botões nem menus.</div>}
      {rows.map((row, ri) => (
        <div key={ri} className="item-card">
          <div className="item-head"><span>Linha {ri + 1}</span><span className="grow" />
            <button className="iconbtn" disabled={ri === 0} aria-label="Subir linha" onClick={() => onChange({ rows: move(rows, ri, -1) })}><LuArrowUp size={14} /></button>
            <button className="iconbtn" disabled={ri === rows.length - 1} aria-label="Descer linha" onClick={() => onChange({ rows: move(rows, ri, 1) })}><LuArrowDown size={14} /></button></div>
          {row.components.map((c, ci) => (
            <div key={ci} className="item-card" style={{ background: "var(--surface)" }}>
              <div className="item-head">
                {c.kind === "button" ? <span className={`dc-btn ${c.style}`} style={{ minHeight: 24, padding: "0 10px" }}>{c.label || "Botão"}</span> : <Badge tone="dia">{NOME_KIND[c.kind]}</Badge>}
                {c.ref ? <span className="lock" title="Identificador interno do bot: não pode ser alterado"><LuLock size={11} /> {c.ref}</span> : <Badge><LuLink size={11} /> link</Badge>}
                <span className="grow" />
                <button className="iconbtn" disabled={ci === 0} aria-label="Mover para a esquerda" onClick={() => set(`${ri}.components`, move(row.components, ci, -1))}><LuArrowUp size={14} style={{ transform: "rotate(-90deg)" }} /></button>
                <button className="iconbtn" disabled={ci === row.components.length - 1} aria-label="Mover para a direita" onClick={() => set(`${ri}.components`, move(row.components, ci, 1))}><LuArrowDown size={14} style={{ transform: "rotate(-90deg)" }} /></button>
                {!c.ref && <button className="iconbtn bad" aria-label="Remover botão" onClick={() => { const nova = removeAt(row.components, ci); onChange({ rows: nova.length ? setIn({ rows }, `rows.${ri}.components`, nova).rows : removeAt(rows, ri) }); }}><LuTrash2 size={14} /></button>}
              </div>
              {c.kind === "button" ? <ButtonEditor c={c} path={`rows.${ri}.components.${ci}`} set={(p, v) => set(p.replace(/^rows\./, ""), v)} errors={errors} /> : <SelectEditor c={c} path={`rows.${ri}.components.${ci}`} set={(p, v) => set(p.replace(/^rows\./, ""), v)} errors={errors} defComp={defMap.get(c.ref)} />}
            </div>
          ))}
        </div>
      ))}
      {todos.filter((c) => c.style === "link" && !c.ref).length < 5 && rows.length < 5 && <div><Button size="sm" variant="ghost" onClick={addLink}><LuPlus size={14} /> Adicionar botão de link</Button></div>}
      <div className="hint">Botões e menus do bot não podem ser removidos nem trocar de função (isso quebraria o sistema), mas você pode mudar textos, emojis, cores e ordem. Botões de <b>link</b> você pode criar livremente.</div>
    </div>
  );
}
