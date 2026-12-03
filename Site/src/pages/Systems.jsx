import { LuSettings, LuToggleRight } from "react-icons/lu";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { SYSTEM_ICONS } from "../components/icons.js";
import { Badge, Button, Card, Switch } from "../components/ui/ui.jsx";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";
import { Link } from "../lib/router.jsx";

export default function Systems() {
  const { gid, reg, cfg, config, overview } = useGuild();
  const toast = useToast();
  const on = (s) => (typeof cfg?.systems?.[s.id]?.enabled === "boolean" ? cfg.systems[s.id].enabled : s.defaultEnabled !== false);
  async function alternar(s, enabled) {
    try { await api(`/guilds/${gid}/config/systems/${s.id}`, { method: "PUT", body: { enabled } }); toast(`${s.name} ${enabled ? "ativado" : "desativado"}.`); config.reload(); overview.reload(); } catch (e) { toast(e.message, "bad"); }
  }
  return (
    <DashLayout title="Sistemas">
      <div className="page-title"><div><h1>Sistemas</h1><p>Ligue ou desligue cada sistema do Polav neste servidor. Sistemas desligados respondem “desativado” aos usuários.</p></div></div>
      <div className="grid g2">
        {(reg?.systems ?? []).map((s) => { const Icon = SYSTEM_ICONS[s.icon] ?? LuToggleRight; return (
          <Card key={s.id} className="fade-up">
            <div className="row" style={{ alignItems: "flex-start" }}>
              <div className="stat"><div className="ic"><Icon /></div></div>
              <div className="grow"><h3>{s.name} {s.isNew && <Badge tone="warn">novo</Badge>}</h3><p className="muted small" style={{ margin: "4px 0 0" }}>{s.description}</p></div>
              {s.toggle ? <Switch on={on(s)} onChange={(v) => alternar(s, v)} label={`Ativar ${s.name}`} /> : <Badge>sempre ativo</Badge>}
            </div>
            <div className="row" style={{ marginTop: 14 }}><Link to={`/dashboard/${gid}/s/${s.id}`} className="btn sm ghost"><LuSettings /> Configurar</Link><span className="faint small">{(reg.messages ?? []).filter((m) => m.system === s.id).length} mensagens editáveis</span></div>
          </Card>); })}
      </div>
    </DashLayout>
  );
}
