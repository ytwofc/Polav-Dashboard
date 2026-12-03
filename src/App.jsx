import { Alert, Empty, PageLoad } from "./components/ui/ui.jsx";
import { GuildProvider } from "./hooks/useGuild.jsx";
import { useAuth, loginUrl } from "./hooks/useAuth.jsx";
import { Link, Routes } from "./lib/router.jsx";
import About from "./pages/About.jsx";
import BotSetup from "./pages/BotSetup.jsx";
import Commands from "./pages/Commands.jsx";
import { Audit, General } from "./pages/General.jsx";
import Kits from "./pages/Kits.jsx";
import Landing from "./pages/Landing.jsx";
import { MessageEdit, MessagesList } from "./pages/Messages.jsx";
import Overview from "./pages/Overview.jsx";
import Servers from "./pages/Servers.jsx";
import SystemPage from "./pages/SystemPage.jsx";
import Systems from "./pages/Systems.jsx";

function GuildArea({ gid, children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoad />;
  if (!user) { location.href = loginUrl(location.pathname); return <PageLoad />; }
  return <GuildProvider gid={gid}><Guard>{children}</Guard></GuildProvider>;
}
import { useGuild } from "./hooks/useGuild.jsx";
function Guard({ children }) {
  const { overview } = useGuild();
  if (overview.error) return <div className="content"><Empty icon="🚫" title="Não foi possível abrir este servidor"><span>{overview.error.message}</span><br /><br /><Link to="/dashboard" className="btn primary">Voltar aos servidores</Link></Empty></div>;
  return children;
}

const area = (fn) => (p) => <GuildArea gid={p.gid} key={p.gid}>{fn(p)}</GuildArea>;

export default function App() {
  return (
    <Routes
      routes={[
        ["/", () => <Landing />], ["/saiba-mais", () => <About />], ["/dashboard", () => <Servers />],
        ["/dashboard/:gid", area(() => <Overview />)],
        ["/dashboard/:gid/setup", area(() => <BotSetup />)],
        ["/dashboard/:gid/systems", area(() => <Systems />)],
        ["/dashboard/:gid/commands", area(() => <Commands />)],
        ["/dashboard/:gid/messages", area(() => <MessagesList />)],
        ["/dashboard/:gid/messages/:key", area((p) => <MessageEdit msgKey={p.key} key={p.key} />)],
        ["/dashboard/:gid/s/:systemId", area((p) => <SystemPage systemId={p.systemId} key={p.systemId} />)],
        ["/dashboard/:gid/kits", area(() => <Kits />)],
        ["/dashboard/:gid/general", area(() => <General />)],
        ["/dashboard/:gid/audit", area(() => <Audit />)],
      ]}
      fallback={<div className="land"><div className="section"><Empty icon="🧭" title="Página não encontrada"><Link to="/" className="btn primary">Ir para o início</Link></Empty></div></div>}
    />
  );
}
