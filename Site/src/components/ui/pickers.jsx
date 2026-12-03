import { useGuild } from "../../hooks/useGuild.jsx";
import { Picker } from "./ui.jsx";

/* Seletores prontos que usam os canais/cargos REAIS do servidor (vindos do Discord). */
const NONE = "Usar o padrão do bot";

export function ChannelPicker({ value, onChange, kind = "text", allowNone = true }) {
  const { channels } = useGuild();
  const cats = Object.fromEntries(channels.filter((c) => c.type === 4).map((c) => [c.id, c.name]));
  const lista = kind === "category"
    ? channels.filter((c) => c.type === 4).sort((a, b) => a.position - b.position).map((c) => ({ value: c.id, label: `📁 ${c.name}` }))
    : channels.filter((c) => [0, 5].includes(c.type)).sort((a, b) => a.position - b.position).map((c) => ({ value: c.id, label: `# ${c.name}`, group: cats[c.parentId] ?? "Sem categoria" }));
  return <Picker value={value === false ? null : value} onChange={onChange} options={lista} placeholder={value === false ? "Nenhum (de propósito)" : kind === "category" ? "Escolher categoria…" : "Escolher canal…"} clearLabel={allowNone ? NONE : undefined} />;
}

export function RolePicker({ value, onChange, allowNone = true }) {
  const { roles } = useGuild();
  return <Picker value={value === false ? null : value} onChange={onChange} options={roles.map((r) => ({ value: r.id, label: `@ ${r.name}` }))} placeholder={value === false ? "Nenhum (de propósito)" : "Escolher cargo…"} clearLabel={allowNone ? NONE : undefined} />;
}

export function MultiRolePicker({ value = [], onChange, max = 10 }) {
  const { roles } = useGuild();
  const nome = (id) => roles.find((r) => r.id === id)?.name ?? "cargo removido";
  return (
    <div className="col" style={{ gap: 8 }}>
      <div className="row wrap">{value.map((id) => <span key={id} className="chip">@{nome(id)} <button className="iconbtn" style={{ width: 18, height: 18 }} onClick={() => onChange(value.filter((x) => x !== id))} aria-label="Remover">×</button></span>)}{!value.length && <span className="faint small">Nenhum cargo selecionado</span>}</div>
      {value.length < max && <Picker value={null} onChange={(id) => id && !value.includes(id) && onChange([...value, id])} options={roles.filter((r) => !value.includes(r.id)).map((r) => ({ value: r.id, label: `@ ${r.name}` }))} placeholder="+ Adicionar cargo…" />}
    </div>
  );
}
