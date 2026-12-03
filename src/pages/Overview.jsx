import { LuBot, LuClock, LuGem, LuMessageSquare, LuSettings, LuTerminal, LuToggleRight, LuZap } from "react-icons/lu";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { SYSTEM_ICONS } from "../components/icons.js";
import { Badge, Card, Empty, Switch } from "../components/ui/ui.jsx";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";
import { ago, uptime } from "../lib/format.js";
import { Link } from "../lib/router.jsx";

const ACOES = { "message.update": "editou uma mensagem", "message.reset": "restaurou uma mensagem", "settings.update": "alterou configurações", "system.toggle": "mudou um sistema", "general.update": "alterou o Bot Setup", "command.update": "alterou um comando", "product.create": "criou um item", "product.update": "editou um item", "product.delete": "removeu um item" };

export default function Overview() {
  const { gid, overview, config } = useGuild();
  const toast = useToast();
  const o = overview.data;
  if (!o) return <DashLayout title="Visão geral"><div className="page-load"><span className="spinner" /></div></DashLayout>;
  const base = `/dashboard/${gid}`;
  const ativos = o.systems.filter((s) => s.enabled).length;

  async function alternar(s, enabled) {
    try { await api(`/guilds/${gid}/config/systems/${s.id}`, { method: "PUT", body: { enabled } }); toast(`${s.name} ${enabled ? "ativado" : "desativado"}.`); overview.reload(); config.reload(); }
    catch (e) { toast(e.message, "bad"); }
  }
  return (
    <DashLayout title="Visão geral">
      <Card className="hero-guild fade-up">
        <span className="gico">{o.guild.icon ? <img src={o.guild.icon} alt="" /> : o.guild.name[0]}</span>
        <div className="grow"><h1 style={{ fontSize: 30 }}>{o.guild.name}</h1>
          <div className="row wrap" style={{ marginTop: 6 }}><Badge tone={o.bot.online ? "ok" : "bad"}>{o.bot.online ? "● Polav conectado" : "● Polav offline"}</Badge>{o.bot.online && <span className="small muted">ping {o.bot.ping ?? "?"} ms • ligado há {uptime(o.bot.startedAt)}</span>}{!o.bot.online && <span className="small muted">visto {ago(o.bot.lastSeen)}</span>}</div></div>
        <Badge tone="dia">{o.level === "admin" ? "Administrador" : "Acesso por cargo"}</Badge>
      </Card>

      <div className="grid g4" style={{ margin: "16px 0" }}>
        {[[LuUsersIcon, o.guild.memberCount ?? "—", "membros"], [LuTerminal, o.commands, "comandos"], [LuZap, `${ativos}/${o.systems.length}`, "sistemas ativos"], [LuMessageSquare, `${o.customized}/${o.messages}`, "mensagens personalizadas"]].map(([Icon, n, l]) => (
          <Card key={l} className="stat fade-up"><div className="ic"><Icon /></div><div><b>{n}</b><span>{l}</span></div></Card>
        ))}
      </div>

      <div className="grid g2">
        <Card title="Atalhos">
          <div className="grid g2" style={{ gap: 10 }}>
            {[[`${base}/messages`, LuMessageSquare, "Mensagens e Embeds"], [`${base}/setup`, LuBot, "Bot Setup"], [`${base}/commands`, LuTerminal, "Comandos"], [`${base}/systems`, LuToggleRight, "Sistemas"], ...(o.shop ? [[`${base}/kits`, LuGem, "Kits da loja"]] : []), [`${base}/general`, LuSettings, "Configurações gerais"]].map(([to, Icon, t]) => <Link key={to} to={to} className="msg-row" style={{ color: "var(--text)" }}><Icon color="var(--diamond)" /> <b>{t}</b></Link>)}
          </div>
        </Card>
        <Card title="Sistemas">
          {o.systems.map((s) => { const Icon = SYSTEM_ICONS[s.icon] ?? LuToggleRight; return (
            <div key={s.id} className="sys-row"><Icon color="var(--diamond)" size={20} /><Link to={`${base}/s/${s.id}`} className="grow" style={{ color: "var(--text)", fontWeight: 700 }}>{s.name}</Link><Switch on={s.enabled} onChange={(v) => alternar(s, v)} label={`Ativar ${s.name}`} /></div>); })}
        </Card>
      </div>

      <Card title="Últimas atividades" style={{ marginTop: 16 }}>
        {!o.recent.length ? <Empty icon="📜" title="Nada por aqui ainda">As alterações feitas no painel aparecem aqui.</Empty> : o.recent.map((a, i) => (
          <div key={i} className="sys-row"><LuClock color="var(--text-faint)" /><div className="grow"><b>{a.userName}</b> {ACOES[a.action] ?? a.action}: <span className="muted">{a.target}</span>{a.summary && <span className="faint small"> — {a.summary}</span>}</div><span className="faint small">{ago(a.at)}</span></div>
        ))}
      </Card>
    </DashLayout>
  );
}
import { LuUsers as LuUsersIcon } from "react-icons/lu";
