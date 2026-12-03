import { useMemo, useState } from "react";
import { LuShield } from "react-icons/lu";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { MultiRolePicker } from "../components/ui/pickers.jsx";
import { Alert, Badge, Button, Card, Empty, Modal, PageLoad, Switch } from "../components/ui/ui.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";

export default function Commands() {
  const { gid } = useGuild();
  const toast = useToast();
  const { data, error, loading, reload } = useAsync(() => api(`/guilds/${gid}/commands`), [gid]);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null);
  const [roles, setRoles] = useState([]);
  const grupos = useMemo(() => {
    const por = {};
    for (const c of data?.commands ?? []) if (`${c.name} ${c.description} ${(c.aliases ?? []).join(" ")}`.toLowerCase().includes(q.toLowerCase())) (por[c.category ?? "Geral"] ??= []).push(c);
    return Object.entries(por).sort(([a], [b]) => a.localeCompare(b));
  }, [data, q]);
  const ov = (n) => data?.overrides?.[n] ?? {};

  async function salvar(nome, corpo) {
    try { await api(`/guilds/${gid}/commands/${encodeURIComponent(nome)}`, { method: "PUT", body: corpo }); toast("Comando atualizado!"); await reload(); } catch (e) { toast(e.message, "bad"); }
  }
  if (loading && !data) return <DashLayout title="Comandos"><PageLoad /></DashLayout>;
  return (
    <DashLayout title="Comandos">
      <div className="page-title"><div><h1>Comandos</h1><p>Lista real de comandos carregados pelo bot ({data?.commands?.length ?? 0}). Desative comandos ou limite por cargo neste servidor.</p></div></div>
      {error && <Alert tone="bad">{error.message}</Alert>}
      {data && !data.synced && <Alert tone="warn">O bot ainda não publicou a lista de comandos. Ligue o Polav com a integração do Dashboard.</Alert>}
      <input className="input" style={{ maxWidth: 360, margin: "12px 0" }} placeholder="Pesquisar comando…" value={q} onChange={(e) => setQ(e.target.value)} />
      {!grupos.length && data?.synced && <Empty icon="🔎" title="Nenhum comando encontrado">Tente outra pesquisa.</Empty>}
      {grupos.map(([cat, lista]) => (
        <Card key={cat} title={`${cat} (${lista.length})`} style={{ marginBottom: 16 }}>
          <table className="tbl"><thead><tr><th>Comando</th><th className="hide-m">Descrição</th><th>Acesso</th><th style={{ width: 70 }}>Ativo</th></tr></thead>
            <tbody>{lista.map((c) => { const o = ov(c.name); const ligado = o.enabled !== false; return (
              <tr key={`${c.type}:${c.name}`}>
                <td><code className="chip">{c.type === "slash" ? "/" : ""}{c.name}</code>{c.type === "slash" && <Badge tone="dia"> slash</Badge>}{c.ownerOnly && <Badge tone="warn"> dono</Badge>}{!!c.aliases?.length && <div className="faint small">aliases: {c.aliases.join(", ")}</div>}{c.usage && <div className="faint small mono">{c.usage}</div>}</td>
                <td className="muted small hide-m">{c.description || "—"}</td>
                <td><Button size="sm" variant="ghost" onClick={() => { setEdit(c); setRoles(o.roleIds ?? []); }}><LuShield /> {o.roleIds?.length ? `${o.roleIds.length} cargo(s)` : "Todos"}</Button></td>
                <td><Switch on={ligado} onChange={(v) => salvar(c.name, { enabled: v })} label={`Ativar ${c.name}`} /></td>
              </tr>); })}</tbody></table>
        </Card>
      ))}
      <Modal open={!!edit} onClose={() => setEdit(null)}>
        <h3>Quem pode usar <code className="chip">{edit?.name}</code></h3>
        <p className="muted small" style={{ margin: "6px 0 12px" }}>Deixe vazio para liberar para todos. Os donos do bot sempre podem usar.</p>
        <MultiRolePicker value={roles} onChange={setRoles} />
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}><Button variant="ghost" onClick={() => setEdit(null)}>Cancelar</Button><Button variant="primary" onClick={async () => { await salvar(edit.name, { roleIds: roles }); setEdit(null); }}>Salvar</Button></div>
      </Modal>
    </DashLayout>
  );
}
