import { useEffect, useState } from "react";
import { LuSave } from "react-icons/lu";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { SettingsForm } from "../components/SettingsForm.jsx";
import { Button, Card, Field, Spinner } from "../components/ui/ui.jsx";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";

export default function BotSetup() {
  const { gid, reg, cfg, config } = useGuild();
  const toast = useToast();
  const [prefix, setPrefix] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (cfg) setPrefix(cfg.general?.prefix ?? ""); }, [cfg]);
  const padrao = reg?.general?.find((g) => g.key === "prefix")?.default ?? "p!";
  async function salvar() {
    setBusy(true);
    try { await api(`/guilds/${gid}/config/general`, { method: "PUT", body: { prefix: prefix || padrao } }); toast("Prefixo salvo!"); config.reload(); } catch (e) { toast(e.message, "bad"); } finally { setBusy(false); }
  }
  return (
    <DashLayout title="Bot Setup">
      <div className="page-title"><div><h1>Bot Setup</h1><p>Prefixo, categorias de tickets, cargos de atendimento e nomes de canais de cada sistema. Só aparecem opções que o bot realmente usa.</p></div></div>
      <Card title="Prefixo dos comandos" style={{ marginBottom: 16 }}>
        <div className="row wrap"><div style={{ width: 160 }}><input className="input mono" value={prefix} placeholder={padrao} maxLength={5} onChange={(e) => setPrefix(e.target.value)} /></div>
          <Button variant="primary" disabled={busy || (prefix || padrao) === (cfg?.general?.prefix ?? padrao)} onClick={salvar}>{busy ? <Spinner /> : <LuSave />} Salvar</Button><span className="muted small">Exemplo: <code className="chip">{prefix || padrao}ajuda</code> (padrão: {padrao})</span></div>
      </Card>
      <div className="grid g2">
        {(reg?.systems ?? []).filter((s) => s.settings.length).map((s) => <Card key={s.id} title={s.name}><SettingsForm system={s} /></Card>)}
      </div>
    </DashLayout>
  );
}
