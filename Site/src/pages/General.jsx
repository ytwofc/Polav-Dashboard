import { useEffect, useState } from "react";
import { LuSave } from "react-icons/lu";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { MultiRolePicker } from "../components/ui/pickers.jsx";
import { Alert, Button, Card, Empty, PageLoad, Spinner } from "../components/ui/ui.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";
import { ago } from "../lib/format.js";

export function General() {
  const { gid, cfg, config, level } = useGuild();
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => setRoles(cfg?.general?.dashboardRoleIds ?? []), [cfg]);
  async function salvar() { setBusy(true); try { await api(`/guilds/${gid}/config/general`, { method: "PUT", body: { dashboardRoleIds: roles } }); toast("Acesso ao painel salvo!"); config.reload(); } catch (e) { toast(e.message, "bad"); } finally { setBusy(false); } }
  return (
    <DashLayout title="Configurações gerais">
      <div className="page-title"><div><h1>Configurações gerais</h1><p>Quem pode usar este painel neste servidor.</p></div></div>
      <Card title="Acesso ao painel">
        <Alert>Donos e administradores sempre têm acesso. Você pode liberar também cargos específicos (eles editam mensagens e sistemas, mas não mexem nesta página).</Alert>
        <div style={{ margin: "14px 0" }}><MultiRolePicker value={roles} onChange={setRoles} /></div>
        {level === "admin" ? <Button variant="primary" onClick={salvar} disabled={busy}>{busy ? <Spinner /> : <LuSave />} Salvar acesso</Button> : <span className="muted small">Somente administradores podem alterar o acesso.</span>}
      </Card>
      <Card title="Segurança" style={{ marginTop: 16 }}>
        <ul className="muted" style={{ margin: 0, paddingLeft: 18 }}><li>O login é feito pelo Discord; suas permissões são conferidas no servidor a cada ação.</li><li>Tokens e segredos nunca chegam ao navegador.</li><li>Todas as alterações ficam registradas no Histórico.</li></ul>
      </Card>
    </DashLayout>
  );
}

export function Audit() {
  const { gid } = useGuild();
  const { data, loading } = useAsync(() => api(`/guilds/${gid}/audit?limit=100`), [gid]);
  return (
    <DashLayout title="Histórico">
      <div className="page-title"><div><h1>Histórico de alterações</h1><p>Quem mudou o quê, e quando.</p></div></div>
      <Card>{loading && !data ? <PageLoad /> : !data?.items.length ? <Empty icon="📜" title="Sem registros">As alterações aparecem aqui.</Empty> : (
        <table className="tbl"><thead><tr><th>Quando</th><th>Quem</th><th>O quê</th><th>Detalhes</th></tr></thead><tbody>{data.items.map((a, i) => <tr key={i}><td className="muted small" title={new Date(a.at).toLocaleString("pt-BR")}>{ago(a.at)}</td><td><b>{a.userName}</b></td><td><code className="chip">{a.action}</code> {a.target}</td><td className="muted small">{a.summary}</td></tr>)}</tbody></table>)}</Card>
    </DashLayout>
  );
}
