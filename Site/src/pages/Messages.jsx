import { useEffect, useMemo, useState } from "react";
import { LuEye, LuRotateCcw, LuSave, LuSend } from "react-icons/lu";
import { clone, templatesEqual, validateTemplate } from "../../shared/core.js";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { PublishModal } from "../components/Publish.jsx";
import { DiscordPreview } from "../components/editor/preview.jsx";
import { MessageEditor } from "../components/editor/MessageEditor.jsx";
import { sampleVars } from "../components/editor/samples.js";
import { Alert, Button, Card, Confirm, Empty, PageLoad, Spinner } from "../components/ui/ui.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useDirtyGuard } from "../hooks/useDirty.js";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";
import { Link, useNavigate } from "../lib/router.jsx";
import { MessageRows } from "./SystemPage.jsx";

export function MessagesList() {
  const { reg } = useGuild();
  const [q, setQ] = useState("");
  const [sis, setSis] = useState("");
  const lista = useMemo(() => (reg?.messages ?? []).filter((m) => (!sis || m.system === sis) && `${m.name} ${m.key} ${m.group}`.toLowerCase().includes(q.toLowerCase())), [reg, q, sis]);
  const porSistema = (reg?.systems ?? []).filter((s) => lista.some((m) => m.system === s.id));
  return (
    <DashLayout title="Mensagens e Embeds">
      <div className="page-title"><div><h1>Mensagens e Embeds</h1><p>Todas as mensagens que o bot envia e que podem ser personalizadas ({reg?.messages?.length ?? 0}).</p></div></div>
      <div className="row wrap" style={{ marginBottom: 14 }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder="Pesquisar mensagem…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="select" style={{ maxWidth: 260 }} value={sis} onChange={(e) => setSis(e.target.value)}><option value="">Todos os sistemas</option>{(reg?.systems ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      {!lista.length && <Empty icon="🔎" title="Nenhuma mensagem encontrada">Tente outra pesquisa.</Empty>}
      {porSistema.map((s) => <Card key={s.id} title={s.name} style={{ marginBottom: 16 }}><MessageRows list={lista.filter((m) => m.system === s.id)} system={s} /></Card>)}
    </DashLayout>
  );
}

export function MessageEdit({ msgKey }) {
  const { gid, reg, config } = useGuild();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, error, loading, reload } = useAsync(() => api(`/guilds/${gid}/messages/${msgKey}`), [gid, msgKey]);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [srvErr, setSrvErr] = useState({});
  const [confirmar, setConfirmar] = useState(false);
  const [modal, setModal] = useState(null);
  const [aba, setAba] = useState("editar");

  const def = data?.def;
  const inicial = useMemo(() => (data ? clone(data.template ?? data.def.default) : null), [data]);
  useEffect(() => { if (inicial) setDraft(clone(inicial)); }, [inicial]);
  const sujo = !!draft && !!inicial && !templatesEqual(draft, inicial);
  useDirtyGuard(sujo);

  const vars = useMemo(() => {
    const todas = [...(reg?.globalVars ?? [])];
    for (const n of def?.vars ?? []) todas.push({ name: n, description: "Variável específica desta mensagem" });
    return todas;
  }, [reg, def]);
  const erros = useMemo(() => (draft && def ? validateTemplate(draft, def.default) : { errors: [] }), [draft, def]);
  const mapa = useMemo(() => Object.fromEntries([...(erros.errors ?? []), ...Object.entries(srvErr).map(([path, message]) => ({ path, message }))].map((e) => [e.path ?? e[0], e.message ?? e[1]])), [erros, srvErr]);

  if (loading && !data) return <DashLayout title="Mensagem"><PageLoad /></DashLayout>;
  if (error || !def) return <DashLayout title="Mensagem"><Empty icon="🧭" title="Mensagem não encontrada">{error?.message}</Empty></DashLayout>;
  if (!draft) return <DashLayout title={def.name}><PageLoad /></DashLayout>;

  async function salvar() {
    setBusy(true); setSrvErr({});
    try { const r = await api(`/guilds/${gid}/messages/${msgKey}`, { method: "PUT", body: { template: draft } }); toast(r.warnings?.length ? `Salva! Atenção: ${r.warnings[0]}` : "Mensagem salva! O bot usa a nova versão em alguns segundos."); config.reload(); reload(); }
    catch (e) { setSrvErr(Object.fromEntries((e.details?.errors ?? []).map((x) => [x.path, x.message]))); toast(e.message, "bad"); } finally { setBusy(false); }
  }
  async function restaurar() { await api(`/guilds/${gid}/messages/${msgKey}`, { method: "DELETE" }); toast("Voltou ao padrão do bot."); setConfirmar(false); config.reload(); reload(); }

  return (
    <DashLayout title={def.name}>
      <div className="page-title">
        <div><div className="small faint"><Link to={`/dashboard/${gid}/messages`}>Mensagens</Link> › <Link to={`/dashboard/${gid}/s/${def.system}`}>{reg?.systems?.find((s) => s.id === def.system)?.name ?? "Sistema"}</Link></div><h1>{def.name}</h1><p>{def.description || "Edite como esta mensagem aparece no Discord."} <code className="chip">{def.key}</code></p></div>
        <div className="row wrap">
          <Button variant="ghost" onClick={() => setModal("test")}><LuEye /> Enviar prévia</Button>
          {def.kind === "panel" && <Button variant="ghost" onClick={() => setModal("panel")}><LuSend /> Publicar</Button>}
          <Button variant="ghost" disabled={!data.template && !sujo} onClick={() => setConfirmar(true)}><LuRotateCcw /> Restaurar padrão</Button>
        </div>
      </div>
      {!!(erros.errors?.length) && <div style={{ marginBottom: 14 }}><Alert tone="warn"><b>{erros.errors.length} problema(s) para corrigir antes de salvar:</b> {erros.errors.slice(0, 3).map((e) => e.message).join(" • ")}</Alert></div>}
      <div className="tabs pv-tabs-m" style={{ display: "none" }} />
      <div className="editor">
        <MessageEditor def={def} value={draft} onChange={setDraft} errors={mapa} vars={vars} />
        <div className="pv"><Card title="Pré-visualização"><DiscordPreview template={draft} vars={sampleVars(reg, def)} /><p className="hint" style={{ marginTop: 10 }}>As partes em <span className="chip var" style={{ cursor: "default" }}>destaque</span> são variáveis, trocadas por exemplos aqui.</p></Card></div>
      </div>
      <div className="savebar"><span className="grow">{sujo ? <b style={{ color: "var(--warn)" }}>Alterações não salvas</b> : <span className="muted">Tudo salvo{data.updatedBy ? ` • última edição por ${data.updatedBy}` : ""}</span>}</span>
        {sujo && <Button variant="ghost" onClick={() => setDraft(clone(inicial))}>Descartar</Button>}
        <Button variant="primary" disabled={!sujo || busy || !erros.ok} onClick={salvar}>{busy ? <Spinner /> : <LuSave />} Salvar mensagem</Button></div>
      <Confirm open={confirmar} danger title="Restaurar o padrão?" confirmLabel="Restaurar" onConfirm={restaurar} onClose={() => setConfirmar(false)}>Suas edições desta mensagem serão apagadas e o bot volta a usar o texto original.</Confirm>
      <PublishModal open={modal === "panel"} onClose={() => setModal(null)} msgKey={msgKey} name={def.name} savedChannel={data.published?.channelId} />
      <PublishModal open={modal === "test"} onClose={() => setModal(null)} msgKey={msgKey} name={def.name} panel={false} />
    </DashLayout>
  );
}
