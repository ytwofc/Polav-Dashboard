import { useEffect, useState } from "react";
import { LuBot, LuCrown, LuGem, LuGift, LuHeadset, LuLayoutDashboard, LuShield, LuSparkles, LuStore, LuTrophy } from "react-icons/lu";
import { Brand } from "../components/layout/DashLayout.jsx";
import { Button } from "../components/ui/ui.jsx";
import { loginUrl, useAuth } from "../hooks/useAuth.jsx";
import { api } from "../lib/api.js";
import { Link } from "../lib/router.jsx";

export function useInvite() {
  const [url, setUrl] = useState("#");
  useEffect(() => { api("/invite").then((r) => setUrl(r.url)).catch(() => {}); }, []);
  return url;
}

export function LandingNav() {
  const { user, logout } = useAuth();
  return (
    <nav className="land-nav">
      <Brand />
      <div className="links"><Link to="/saiba-mais">Saiba mais</Link><Link to="/dashboard">Painel de controle</Link></div>
      <span className="grow" />
      {user ? <button className="userpill" onClick={() => (location.href = "/dashboard")} title="Abrir painel"><img src={user.avatar} alt="" />{user.name}</button> : <a className="btn sm" href={loginUrl()}>Entrar</a>}
      {user && <button className="btn sm ghost" onClick={logout}>Sair</button>}
    </nav>
  );
}

export const LandingFoot = () => <footer className="land-foot">🐻‍❄️ Polav • Feito com carinho para a comunidade de Minecraft • <Link to="/saiba-mais" style={{ color: "#fff" }}>Funcionalidades</Link></footer>;

const FEATURES = [
  [LuStore, "Loja com Pix automático", "Kits, VIPs, bases e farms com QR Code, “copia e cola” e confirmação automática quando o pagamento cai."],
  [LuHeadset, "Tickets completos", "Atendimento, suporte, staff, parcerias, divulgação e pedidos de serviços — cada um com seu fluxo."],
  [LuGift, "Sorteios com peso VIP", "Sorteios interativos com botão de participar, lista de participantes e mais chances para VIPs."],
  [LuTrophy, "Meta mensal", "Barra de diamantes do Minecraft que enche a cada compra aprovada e reinicia todo mês."],
  [LuShield, "Moderação", "Banir, expulsar, silenciar, avisar, limpar e travar canais, com registro e permissões."],
  [LuLayoutDashboard, "Dashboard web", "Edite embeds, botões, menus, kits e configurações sem mexer em código. Tudo com pré-visualização."],
];

export default function Landing() {
  const invite = useInvite();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  useEffect(() => { api("/stats").then(setStats).catch(() => {}); }, []);
  const painel = user ? "/dashboard" : loginUrl();
  return (
    <div className="land">
      <LandingNav />
      <header className="hero">
        <div className="fade-up">
          <h1>Olá, eu sou o <span className="name">Polav</span></h1>
          <p className="sub">O bot de Minecraft que cuida da sua loja, dos tickets e da sua comunidade no Discord ❄️</p>
          <div className="hero-btns">
            <a className="btn primary" href={invite} target="_blank" rel="noreferrer"><LuSparkles /> Adicionar ao Discord</a>
            <Link to="/saiba-mais" className="btn emerald"><LuGem /> Saiba Mais</Link>
            {user ? <Link to="/dashboard" className="btn amethyst"><LuBot /> Painel de Controle</Link> : <a className="btn amethyst" href={painel}><LuBot /> Painel de Controle</a>}
          </div>
          <div className="hero-stats">
            <div><b>{stats ? stats.guilds : "—"}</b><span>servidores</span></div>
            <div><b>{stats ? stats.commands : "—"}</b><span>comandos</span></div>
            <div><b>{stats?.online ? "Online" : stats ? "Offline" : "—"}</b><span>status</span></div>
          </div>
        </div>
        <div className="hero-art"><img src="/assets/polav-bear.png" alt="Polav, o urso polar com óculos pixelados e bigode" width="440" height="440" /><span className="spark" style={{ top: "6%", left: "4%" }}>💎</span><span className="spark" style={{ bottom: "10%", right: "2%", animationDelay: "1s" }}>⛏️</span><span className="spark" style={{ top: "4%", right: "10%", animationDelay: "2s" }}>❄️</span></div>
      </header>

      <section className="section">
        <h2>Tudo o que o seu servidor precisa</h2>
        <p className="lead">Feito do jeito que a comunidade de Minecraft usa de verdade — e controlado por um painel bonito, sem editar código.</p>
        <div className="feat-grid">{FEATURES.map(([Icon, t, d]) => <div key={t} className="feat"><div className="ico"><Icon /></div><h3>{t}</h3><p>{d}</p></div>)}</div>
      </section>

      <section className="cta">
        <h2 style={{ color: "#fff", fontSize: "clamp(26px,4vw,38px)", marginBottom: 18 }}>Pronto para começar? <LuCrown style={{ verticalAlign: "-4px" }} /></h2>
        <div className="hero-btns" style={{ justifyContent: "center" }}>
          <a className="btn primary lg" href={invite} target="_blank" rel="noreferrer">+ Adicionar ao Discord</a>
          <a className="btn amethyst lg" href={painel}>Abrir painel</a>
        </div>
      </section>
      <LandingFoot />
    </div>
  );
}
