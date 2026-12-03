import { useState } from "react";
import { LuPencil, LuSend } from "react-icons/lu";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { PublishModal } from "../components/Publish.jsx";
import { SettingsForm } from "../components/SettingsForm.jsx";
import { Alert, Badge, Card, Empty, Switch, Tabs } from "../components/ui/ui.jsx";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";
import { Link } from "../lib/router.jsx";

export function MessageRows({ list, system }) {
  const { gid, cfg } = useGuild();
  const [pub, setPub] = useState(null);
  const grupos = [...new Set(list.map((m) => m.group ?? "Mensagens"))];
  return (
    <>
      {grupos.map((g) => (
        <div key={g}><div className="group-h">{g}</div>
          {list.filter((m) => (m.group ?? "Mensagens") === g).map((m) => (
            <div key={m.key} className="msg-row">
              <div className="grow"><Link to={`/dashboard/${gid}/messages/${m.key}`} style={{ color: "var(--text)", fontWeight: 800 }}>{m.name}</Link>{m.description && <div className="small faint">{m.description}</div>}</div>
              {cfg?.customized?.[m.key] ? <Badge tone="dia">personalizada</Badge> : <Badge>padrão</Badge>}
              {m.kind === "panel" && <button className="btn sm ghost" onClick={() => setPub(m)}><LuSend /> Publicar</button>}
              <Link to={`/dashboard/${gid}/messages/${m.key}`} className="btn sm primary"><LuPencil /> Editar</Link>
            </div>
          ))}
        </div>
      ))}
      <PublishModal open={!!pub} onClose={() => setPub(null)} msgKey={pub?.key} name={pub?.name} />
    </>
  );
}

export default function SystemPage({ systemId }) {
  const { gid, systemById, messagesOf, cfg, config, overview } = useGuild();
  const toast = useToast();
  const [aba, setAba] = useState("mensagens");
  const s = systemById(systemId);
  if (!s) return <DashLayout title="Sistema"><Empty icon="🧭" title="Sistema não encontrado">O catálogo do bot não tem este sistema.</Empty></DashLayout>;
  const ligado = typeof cfg?.systems?.[s.id]?.enabled === "boolean" ? cfg.systems[s.id].enabled : s.defaultEnabled !== false;
  async function alternar(v) { try { await api(`/guilds/${gid}/config/systems/${s.id}`, { method: "PUT", body: { enabled: v } }); toast(`${s.name} ${v ? "ativado" : "desativado"}.`); config.reload(); overview.reload(); } catch (e) { toast(e.message, "bad"); } }
  const mensagens = messagesOf(s.id);
  return (
    <DashLayout title={s.name}>
      <div className="page-title"><div><h1>{s.name} {s.isNew && <Badge tone="warn">novo</Badge>}</h1><p>{s.description}</p></div>
        {s.toggle && <div className="row"><span className="muted">{ligado ? "Ativado" : "Desativado"}</span><Switch on={ligado} onChange={alternar} label="Ativar sistema" /></div>}</div>
      {s.isNew && <div style={{ marginBottom: 14 }}><Alert tone="warn">Este sistema <b>não existia no código original</b> do bot: foi criado junto com o Dashboard e vem desativado por padrão.</Alert></div>}
      <Tabs tabs={[["mensagens", `Mensagens (${mensagens.length})`], ["config", `Configurações (${s.settings.length})`]]} value={aba} onChange={setAba} />
      <div style={{ marginTop: 18 }}>
        {aba === "mensagens" ? (mensagens.length ? <MessageRows list={mensagens} system={s} /> : <Empty title="Sem mensagens editáveis">Este sistema ainda não tem mensagens no catálogo.</Empty>) : <Card><SettingsForm system={s} /></Card>}
      </div>
    </DashLayout>
  );
}
