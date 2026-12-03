import { LuArrowDown, LuArrowUp, LuImage, LuLayers, LuMessageSquare, LuPlus, LuTrash2 } from "react-icons/lu";
import { clone } from "../../../shared/core.js";
import { move, removeAt, setIn } from "../../lib/immutable.js";
import { Button } from "../ui/ui.jsx";
import { ComponentsEditor } from "./ComponentsEditor.jsx";
import { ColorInput, Field, Section, Toggle, VarChips, VarInput } from "./controls.jsx";

const EMBED_VAZIA = () => ({ title: "", description: "", url: "", color: "#5865F2", timestamp: false, author: { name: "", iconUrl: "", url: "" }, thumbnail: "", image: "", footer: { text: "", iconUrl: "" }, fields: [] });

function EmbedEditor({ e, i, set, errors, vars, onRemove, onMove, total }) {
  const er = (k) => errors[`embeds.${i}.${k}`];
  const p = (k) => `embeds.${i}.${k}`;
  const campos = e.fields ?? [];
  return (
    <Section icon={<LuLayers />} title={`Embed ${i + 1}${e.title ? ` — ${e.title.slice(0, 28)}` : ""}`} defaultOpen={i === 0}
      actions={<>
        <button className="iconbtn" disabled={i === 0} aria-label="Subir embed" onClick={() => onMove(-1)}><LuArrowUp size={14} /></button>
        <button className="iconbtn" disabled={i === total - 1} aria-label="Descer embed" onClick={() => onMove(1)}><LuArrowDown size={14} /></button>
        <button className="iconbtn bad" aria-label="Remover embed" onClick={onRemove}><LuTrash2 size={14} /></button></>}>
      <div className="two">
        <Field label="Título" error={er("title")}><VarInput value={e.title} maxLength={256} error={er("title")} onChange={(v) => set(p("title"), v)} /></Field>
        <Field label="Link do título (opcional)" error={er("url")}><VarInput value={e.url} error={er("url")} placeholder="https://…" onChange={(v) => set(p("url"), v)} /></Field>
      </div>
      <Field label="Descrição" error={er("description")} hint="Aceita **negrito**, *itálico*, __sublinhado__, ~~riscado~~, `código`, > citação, # título e emojis.">
        <VarInput multiline rows={6} value={e.description} maxLength={4096} error={er("description")} onChange={(v) => set(p("description"), v)} />
      </Field>
      <div className="two">
        <Field label="Cor da barra lateral" error={er("color")}><ColorInput value={e.color} error={er("color")} onChange={(v) => set(p("color"), v)} /></Field>
        <Field label="Data e hora"><Toggle label="Mostrar horário no rodapé" on={e.timestamp} onChange={(v) => set(p("timestamp"), v)} /></Field>
      </div>
      <div className="two">
        <Field label="Imagem principal (URL)" error={er("image")}><VarInput value={e.image} error={er("image")} placeholder="https://…" onChange={(v) => set(p("image"), v)} /></Field>
        <Field label="Miniatura / thumbnail (URL)" error={er("thumbnail")} hint="Use %user_avatar% para a foto do usuário."><VarInput value={e.thumbnail} error={er("thumbnail")} placeholder="https://…" onChange={(v) => set(p("thumbnail"), v)} /></Field>
      </div>
      <div className="two">
        <Field label="Autor (texto)" error={er("author.name")}><VarInput value={e.author?.name} maxLength={256} onChange={(v) => set(p("author.name"), v)} /></Field>
        <Field label="Ícone do autor (URL)" error={er("author.iconUrl")}><VarInput value={e.author?.iconUrl} error={er("author.iconUrl")} placeholder="https://…" onChange={(v) => set(p("author.iconUrl"), v)} /></Field>
      </div>
      <div className="two">
        <Field label="Rodapé (texto)" error={er("footer.text")}><VarInput value={e.footer?.text} maxLength={2048} onChange={(v) => set(p("footer.text"), v)} /></Field>
        <Field label="Ícone do rodapé (URL)" error={er("footer.iconUrl")}><VarInput value={e.footer?.iconUrl} error={er("footer.iconUrl")} placeholder="https://…" onChange={(v) => set(p("footer.iconUrl"), v)} /></Field>
      </div>
      <div className="col">
        <div className="label">Campos ({campos.length}/25)</div>
        {er("fields") && <span className="err-msg">{er("fields")}</span>}
        {campos.map((f, j) => (
          <div key={j} className="item-card">
            <div className="item-head"><span>Campo {j + 1}</span><span className="grow" /><Toggle label="Lado a lado" on={f.inline} onChange={(v) => set(p(`fields.${j}.inline`), v)} />
              <button className="iconbtn" disabled={j === 0} aria-label="Subir campo" onClick={() => set(p("fields"), move(campos, j, -1))}><LuArrowUp size={14} /></button>
              <button className="iconbtn" disabled={j === campos.length - 1} aria-label="Descer campo" onClick={() => set(p("fields"), move(campos, j, 1))}><LuArrowDown size={14} /></button>
              <button className="iconbtn bad" aria-label="Remover campo" onClick={() => set(p("fields"), removeAt(campos, j))}><LuTrash2 size={14} /></button></div>
            <Field label="Nome" error={er(`fields.${j}.name`)}><VarInput value={f.name} maxLength={256} error={er(`fields.${j}.name`)} onChange={(v) => set(p(`fields.${j}.name`), v)} /></Field>
            <Field label="Valor" error={er(`fields.${j}.value`)}><VarInput multiline rows={3} value={f.value} maxLength={1024} error={er(`fields.${j}.value`)} onChange={(v) => set(p(`fields.${j}.value`), v)} /></Field>
          </div>
        ))}
        {campos.length < 25 && <div><Button size="sm" variant="ghost" onClick={() => set(p("fields"), [...campos, { name: "Novo campo", value: "Valor", inline: false }])}><LuPlus size={14} /> Adicionar campo</Button></div>}
      </div>
    </Section>
  );
}

/** Editor universal: mensagem normal + embeds + componentes. Usado por TODOS os sistemas. */
export function MessageEditor({ def, value, onChange, errors = {}, vars }) {
  const t = value;
  const set = (caminho, v) => onChange(setIn(t, caminho, v));
  const embeds = t.embeds ?? [];
  return (
    <div className="form">
      <Section icon={<LuMessageSquare />} title="Mensagem normal (texto)" badge={t.content ? null : <span className="faint small">vazio</span>}>
        <VarChips vars={vars} />
        <Field label="Texto acima da embed" error={errors.content} hint="Menções como <@%user_id%> funcionam. Deixe vazio para não enviar texto.">
          <VarInput multiline rows={3} value={t.content} maxLength={2000} error={errors.content} onChange={(v) => set("content", v)} />
        </Field>
      </Section>

      {embeds.map((e, i) => (
        <EmbedEditor key={i} e={e} i={i} total={embeds.length} set={set} errors={errors} vars={vars}
          onRemove={() => onChange({ ...t, embeds: removeAt(embeds, i) })} onMove={(d) => onChange({ ...t, embeds: move(embeds, i, d) })} />
      ))}
      {embeds.length < 10 && <div><Button variant="ghost" size="sm" onClick={() => onChange({ ...t, embeds: [...embeds, EMBED_VAZIA()] })}><LuPlus size={14} /> {embeds.length ? "Adicionar outra embed" : "Adicionar embed"}</Button></div>}

      <Section icon={<LuImage />} title="Botões e menus" badge={<span className="faint small">{(t.rows ?? []).flatMap((r) => r.components).length} componente(s)</span>}>
        <ComponentsEditor rows={t.rows ?? []} errors={errors} defRows={def.default.rows} vars={vars} onChange={(patch) => onChange({ ...t, ...patch })} />
      </Section>
    </div>
  );
}

export const novoTemplate = (def) => clone(def.default);
