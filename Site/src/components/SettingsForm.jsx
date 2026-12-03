import { useEffect, useState } from "react";
import { LuSave } from "react-icons/lu";
import { renderChannelName } from "../../shared/core.js";
import { api } from "../lib/api.js";
import { useGuild } from "../hooks/useGuild.jsx";
import { useDirtyGuard } from "../hooks/useDirty.js";
import { useToast } from "../hooks/useToast.jsx";
import { SAMPLE } from "./editor/samples.js";
import { VarChips, VarInput } from "./editor/controls.jsx";
import { ChannelPicker, RolePicker } from "./ui/pickers.jsx";
import { Button, Field, Spinner } from "./ui/ui.jsx";

/* Formulário gerado a partir do que o BOT declara em cada sistema (categorias, cargos, nomes…). */
export function SettingsForm({ system, hideTitle }) {
  const { gid, cfg, config } = useGuild();
  const toast = useToast();
  const salvo = cfg?.settings?.[system.id] ?? {};
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState(null);
  useEffect(() => setDraft({}), [system.id, config.data]);
  const sujo = Object.keys(draft).length > 0;
  useDirtyGuard(sujo);
  const valor = (k) => (k in draft ? draft[k] : salvo[k]);
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  async function salvar() {
    setBusy(true); setErro(null);
    try { await api(`/guilds/${gid}/config/settings/${system.id}`, { method: "PUT", body: { values: draft } }); toast("Configurações salvas! O bot aplica em alguns segundos."); config.reload(); setDraft({}); }
    catch (e) { setErro(e.message); toast(e.message, "bad"); } finally { setBusy(false); }
  }

  if (!system.settings.length) return <div className="faint">Este sistema não tem configurações além das mensagens.</div>;
  return (
    <div className="col" style={{ gap: 16 }}>
      {system.settings.map((s) => {
        const v = valor(s.key);
        const vars = (s.vars ?? []).map((n) => ({ name: n }));
        return (
          <Field key={s.key} label={s.label} hint={s.help}>
            {["category", "channel"].includes(s.type) && <ChannelPicker kind={s.type === "category" ? "category" : "text"} value={v} onChange={(x) => set(s.key, x)} />}
            {s.type === "role" && <RolePicker value={v} onChange={(x) => set(s.key, x)} />}
            {["category", "channel", "role"].includes(s.type) && <label className="row small muted"><input type="checkbox" checked={v === false} onChange={(e) => set(s.key, e.target.checked ? false : null)} /> Não usar nenhum(a) (ignorar o padrão do bot)</label>}
            {s.type === "pattern" && (<>
              <VarInput value={v ?? s.default ?? ""} maxLength={100} onChange={(x) => set(s.key, x)} />
              <VarChips vars={vars} />
              <div className="small"><span className="faint">Resultado de exemplo: </span><code className="chip" style={{ background: "var(--surface-3)", color: "var(--text)" }}>{renderChannelName(v ?? s.default ?? "", SAMPLE)}</code></div>
            </>)}
            {s.type === "number" && <input className="input" type="number" min={s.min} max={s.max} value={v ?? s.default ?? ""} onChange={(e) => set(s.key, e.target.value === "" ? null : Number(e.target.value))} />}
            {s.type === "text" && <input className="input" value={v ?? s.default ?? ""} maxLength={s.maxLength} onChange={(e) => set(s.key, e.target.value)} />}
          </Field>
        );
      })}
      {erro && <div className="err-msg">{erro}</div>}
      <div className="row"><Button variant="primary" disabled={!sujo || busy} onClick={salvar}>{busy ? <Spinner /> : <LuSave />} Salvar configurações</Button>{sujo && <Button variant="ghost" onClick={() => setDraft({})}>Descartar</Button>}</div>
    </div>
  );
}
