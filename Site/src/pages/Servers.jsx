import { useEffect } from "react";
import { LuExternalLink, LuSettings } from "react-icons/lu";
import { Brand } from "../components/layout/DashLayout.jsx";
import { Alert, Button, Empty, PageLoad } from "../components/ui/ui.jsx";
import { loginUrl, useAuth } from "../hooks/useAuth.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { api } from "../lib/api.js";
import { Link } from "../lib/router.jsx";

export default function Servers() {
  const { user, loading, logout } = useAuth();
  useEffect(() => { if (!loading && !user) location.href = loginUrl("/dashboard"); }, [loading, user]);
  const { data, error, loading: carregando } = useAsync(() => (user ? api("/guilds") : Promise.resolve(null)), [user?.id ?? user?.name]);
  if (loading || !user) return <PageLoad />;
  return (
    <div className="land" style={{ background: "var(--bg)" }}>
      <nav className="land-nav" style={{ background: "var(--bg-2)" }}><Brand /><span className="grow" /><span className="row"><img src={user.avatar} alt="" width="32" height="32" style={{ borderRadius: "50%" }} /><b>{user.name}</b><Button size="sm" variant="ghost" onClick={logout}>Sair</Button></span></nav>
      <div className="content" style={{ position: "relative", zIndex: 2 }}>
        <div className="page-title"><div><h1>Seus servidores</h1><p>Escolha onde configurar o Polav. Só aparecem servidores em que você é administrador (ou tem cargo liberado).</p></div></div>
        {carregando && <PageLoad />}
        {error && <Alert tone="bad">{error.message}</Alert>}
        {data && !data.guilds.length && <Empty icon="🏝️" title="Nenhum servidor encontrado">Você precisa ser administrador de um servidor para usar o painel.</Empty>}
        <div className="grid g3">
          {data?.guilds.map((g) => (
            <div key={g.id} className="server-card fade-up">
              <span className="gico">{g.icon ? <img src={g.icon} alt="" /> : g.name[0]}</span>
              <div className="grow"><b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.name}</b><span className="small faint">{g.owner ? "Dono" : "Administrador"}</span></div>
              {g.botPresent ? <Link to={`/dashboard/${g.id}`} className="btn primary sm"><LuSettings /> Configurar</Link> : <a href={g.inviteUrl} target="_blank" rel="noreferrer" className="btn emerald sm"><LuExternalLink /> Adicionar</a>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
