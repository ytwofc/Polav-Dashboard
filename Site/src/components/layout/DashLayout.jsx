import { useState } from "react";
import { LuBot, LuGem, LuHistory, LuLayoutDashboard, LuLogOut, LuMenu, LuMessageSquare, LuSettings, LuTerminal, LuToggleRight } from "react-icons/lu";
import { useAuth } from "../../hooks/useAuth.jsx";
import { useGuild } from "../../hooks/useGuild.jsx";
import { Link, usePath } from "../../lib/router.jsx";
import { SYSTEM_ICONS } from "../icons.js";
import { PageLoad } from "../ui/ui.jsx";

export const Brand = ({ to = "/" }) => <Link to={to} className="brand"><img src="/assets/polav-bear.png" alt="" /><span>Polav</span></Link>;

function NavLink({ to, icon: Icon, children, dot }) {
  const path = usePath();
  const on = to === path || (to.length > 20 && path.startsWith(to + "/")) ;
  return <Link to={to} className={`nav-a ${on ? "on" : ""}`} aria-current={on ? "page" : undefined}><Icon />{children}{dot !== undefined && <span className={`dot ${dot ? "on" : ""}`} />}</Link>;
}

function Sidebar({ open, onNavigate }) {
  const { gid, reg, guild, cfg, overview } = useGuild();
  const base = `/dashboard/${gid}`;
  const sistemas = reg?.systems ?? [];
  const ativo = (s) => (s.toggle ? (typeof cfg?.systems?.[s.id]?.enabled === "boolean" ? cfg.systems[s.id].enabled : s.defaultEnabled !== false) : undefined);
  const grupo = (g) => sistemas.filter((s) => s.group === g);
  return (
    <aside className={`side ${open ? "open" : ""}`} onClick={onNavigate}>
      <Brand />
      <Link to="/dashboard" className="gpick" title="Trocar de servidor">
        <span className="gico">{guild?.icon ? <img src={guild.icon} alt="" /> : (guild?.name ?? "?")[0]}</span>
        <span className="grow"><span className="nm" style={{ display: "block" }}>{guild?.name ?? "…"}</span><span className="faint small">Trocar servidor</span></span>
      </Link>
      <NavLink to={base} icon={LuLayoutDashboard}>Visão geral</NavLink>
      <NavLink to={`${base}/setup`} icon={LuBot}>Bot Setup</NavLink>
      <div className="nav-sec">Configurações do servidor</div>
      <NavLink to={`${base}/systems`} icon={LuToggleRight}>Sistemas</NavLink>
      <NavLink to={`${base}/commands`} icon={LuTerminal}>Comandos</NavLink>
      <NavLink to={`${base}/messages`} icon={LuMessageSquare}>Mensagens e Embeds</NavLink>
      {overview.data?.shop && <NavLink to={`${base}/kits`} icon={LuGem}>Kits</NavLink>}
      {["Sistemas", "Tickets"].map((g) => !!grupo(g).length && (
        <div key={g}><div className="nav-sec">{g}</div>
          {grupo(g).map((s) => <NavLink key={s.id} to={`${base}/s/${s.id}`} icon={SYSTEM_ICONS[s.icon] ?? LuToggleRight} dot={ativo(s)}>{s.name}</NavLink>)}</div>
      ))}
      <div className="nav-sec">Painel</div>
      <NavLink to={`${base}/general`} icon={LuSettings}>Configurações gerais</NavLink>
      <NavLink to={`${base}/audit`} icon={LuHistory}>Histórico</NavLink>
    </aside>
  );
}

export function DashLayout({ title, children }) {
  const { user, logout } = useAuth();
  const { bot, overview, registry } = useGuild();
  const [aberto, setAberto] = useState(false);
  return (
    <div className="dash">
      <div className={`scrim ${aberto ? "show" : ""}`} onClick={() => setAberto(false)} />
      <Sidebar open={aberto} onNavigate={() => setAberto(false)} />
      <div className="main">
        <header className="top">
          <button className="iconbtn burger" aria-label="Abrir menu" onClick={() => setAberto(true)}><LuMenu /></button>
          <span className="crumbs grow">{title}</span>
          <span className={`status ${bot?.online ? "on" : ""}`} title={bot?.online ? `Ping ${bot.ping ?? "?"}ms` : "O bot não respondeu nos últimos minutos"}><i />{bot?.online ? "Polav online" : "Polav offline"}</span>
          {user && <span className="row"><img src={user.avatar} alt="" width="32" height="32" style={{ borderRadius: "50%" }} /><button className="iconbtn" aria-label="Sair" title="Sair" onClick={logout}><LuLogOut /></button></span>}
        </header>
        <main className="content" key={title}>
          {registry.data && !registry.data.ready && <div className="alert warn" style={{ marginBottom: 16 }}>O bot ainda não publicou seu catálogo. Ligue o Polav com a integração do Dashboard (veja o README) e recarregue.</div>}
          {overview.loading && !overview.data ? <PageLoad /> : children}
        </main>
      </div>
    </div>
  );
}
