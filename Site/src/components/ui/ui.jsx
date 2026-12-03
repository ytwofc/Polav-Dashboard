import { useEffect, useRef, useState } from "react";
import { LuCircleAlert, LuInfo, LuTriangleAlert } from "react-icons/lu";

export const Button = ({ variant = "", size = "", className = "", children, ...p }) => (
  <button className={`btn ${variant} ${size} ${className}`} {...p}>{children}</button>
);
export const Card = ({ title, actions, children, className = "", ...p }) => (
  <section className={`card ${className}`} {...p}>
    {(title || actions) && <div className="card-head"><h3>{title}</h3><div className="row">{actions}</div></div>}
    {children}
  </section>
);
export const Badge = ({ tone = "", children }) => <span className={`badge ${tone}`}>{children}</span>;
export const Spinner = () => <span className="spinner" role="progressbar" aria-label="Carregando" />;
export const PageLoad = () => <div className="page-load"><Spinner /></div>;
export const Empty = ({ icon = "🪨", title, children }) => (
  <div className="empty"><div className="big">{icon}</div><h3>{title}</h3><p>{children}</p></div>
);
export const Alert = ({ tone = "info", children }) => (
  <div className={`alert ${tone}`}>{tone === "bad" ? <LuCircleAlert size={20} /> : tone === "warn" ? <LuTriangleAlert size={20} /> : <LuInfo size={20} />}<div>{children}</div></div>
);

export const Switch = ({ on, onChange, disabled, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`switch ${on ? "on" : ""}`} onClick={() => onChange(!on)} />
);

export function Field({ label, hint, error, children, className = "" }) {
  return (
    <div className={`field ${className}`}>
      {label && <label>{label}</label>}
      {children}
      {error ? <span className="err-msg">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Modal({ open, onClose, children }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && onClose?.();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}><div className="modal" role="dialog" aria-modal="true">{children}</div></div>;
}

// Confirmação antes de operações destrutivas
export function Confirm({ open, title, children, confirmLabel = "Confirmar", danger, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose}>
      <h3>{title}</h3>
      <div className="muted" style={{ margin: "6px 0 18px" }}>{children}</div>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant={danger ? "danger" : "primary"} disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{busy ? <Spinner /> : confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return <div className="tabs" role="tablist">{tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={value === id} className={`tab ${value === id ? "on" : ""}`} onClick={() => onChange(id)}>{label}</button>)}</div>;
}

// Dropdown pesquisável genérico: options = [{value, label, group?, hint?}]
export function Picker({ value, onChange, options, placeholder = "Selecionar…", clearLabel, disabled }) {
  const [aberto, setAberto] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef(null);
  useEffect(() => {
    if (!aberto) return;
    const f = (e) => !ref.current?.contains(e.target) && setAberto(false);
    addEventListener("mousedown", f);
    return () => removeEventListener("mousedown", f);
  }, [aberto]);
  const atual = options.find((o) => o.value === value);
  const filtradas = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
  let ultimoGrupo = null;
  return (
    <div className="dd" ref={ref}>
      <button type="button" className="input row spread" disabled={disabled} style={{ cursor: "pointer", textAlign: "left" }} onClick={() => setAberto((a) => !a)}>
        <span className={atual ? "" : "faint"}>{atual ? atual.label : placeholder}</span><span className="faint">▾</span>
      </button>
      {aberto && (
        <div className="dd-menu">
          <div style={{ padding: 8 }}><input autoFocus className="input" placeholder="Pesquisar…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {clearLabel && <div className="dd-item" onClick={() => { onChange(null); setAberto(false); }}>{clearLabel}</div>}
          {filtradas.map((o) => {
            const sep = o.group && o.group !== ultimoGrupo ? <div key={"g" + o.group} className="dd-sep">{o.group}</div> : null;
            ultimoGrupo = o.group ?? ultimoGrupo;
            return [sep, <div key={o.value} className={`dd-item ${o.value === value ? "sel" : ""}`} onClick={() => { onChange(o.value); setAberto(false); setQ(""); }}>{o.label}{o.hint && <span className="faint small">{o.hint}</span>}</div>];
          })}
          {!filtradas.length && <div className="dd-item faint">Nada encontrado</div>}
        </div>
      )}
    </div>
  );
}
