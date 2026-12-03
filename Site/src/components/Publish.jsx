import { useState } from "react";
import { LuExternalLink, LuSend } from "react-icons/lu";
import { useGuild } from "../hooks/useGuild.jsx";
import { runJob } from "../lib/jobs.js";
import { ChannelPicker } from "./ui/pickers.jsx";
import { Alert, Button, Field, Modal, Spinner } from "./ui/ui.jsx";

/* Publicar um painel no Discord (ou enviar uma prévia) — quem envia é o bot. */
export function PublishModal({ open, onClose, msgKey, name, panel = true, savedChannel }) {
  const { gid } = useGuild();
  const [canal, setCanal] = useState(savedChannel ?? null);
  const [modo, setModo] = useState(savedChannel ? "update" : "send");
  const [estado, setEstado] = useState({ busy: false, erro: null, ok: null });

  async function enviar() {
    setEstado({ busy: true, erro: null, ok: null });
    try {
      const r = await runJob(gid, panel ? "publish_panel" : "send_test", { key: msgKey, channelId: canal, ...(panel ? { mode: modo } : {}) });
      setEstado({ busy: false, erro: null, ok: r });
    } catch (e) { setEstado({ busy: false, erro: e.message, ok: null }); }
  }
  return (
    <Modal open={open} onClose={onClose}>
      <h3>{panel ? "Publicar painel" : "Enviar prévia"}</h3>
      <p className="muted" style={{ marginTop: 4 }}>{name}</p>
      <div className="col" style={{ margin: "14px 0" }}>
        <Field label="Canal"><ChannelPicker value={canal} onChange={setCanal} allowNone={false} /></Field>
        {panel && (
          <Field label="O que fazer">
            <div className="col" style={{ gap: 6 }}>
              <label className="row"><input type="radio" checked={modo === "send"} onChange={() => setModo("send")} /> Enviar uma <b>nova</b> mensagem</label>
              <label className="row"><input type="radio" checked={modo === "update"} onChange={() => setModo("update")} /> <b>Atualizar</b> o painel já publicado (se não existir, envia um novo)</label>
            </div>
          </Field>
        )}
        {!panel && <Alert>A prévia é enviada sem botões nem menus, só para você conferir o visual.</Alert>}
        {estado.erro && <Alert tone="bad">{estado.erro}</Alert>}
        {estado.ok && <Alert tone="info">✅ Pronto! {estado.ok.url && <a href={estado.ok.url} target="_blank" rel="noreferrer">Abrir mensagem <LuExternalLink size={13} /></a>}</Alert>}
      </div>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Button variant="ghost" onClick={onClose}>Fechar</Button>
        <Button variant="primary" disabled={!canal || estado.busy} onClick={enviar}>{estado.busy ? <Spinner /> : <LuSend />} {panel ? "Publicar" : "Enviar"}</Button>
      </div>
    </Modal>
  );
}
