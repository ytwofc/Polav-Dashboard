import { useRef, useState } from "react";
import { LuChevronDown } from "react-icons/lu";
import { Field, Switch } from "../ui/ui.jsx";

/* Campo de texto que lembra onde está o cursor: os chips de variável inserem nele. */
let ativo = null;

export function VarInput({ value, onChange, multiline, error, placeholder, maxLength, rows = 4, mono }) {
  const ref = useRef(null);
  const Tag = multiline ? "textarea" : "input";
  const registrar = () => {
    ativo = {
      el: ref.current,
      inserir: (txt) => {
        const el = ref.current; const ini = el.selectionStart ?? value.length, fim = el.selectionEnd ?? value.length;
        const novo = (value ?? "").slice(0, ini) + txt + (value ?? "").slice(fim);
        onChange(novo);
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(ini + txt.length, ini + txt.length); });
      },
    };
  };
  return <Tag ref={ref} className={`${multiline ? "textarea" : "input"} ${error ? "err" : ""} ${mono ? "mono" : ""}`} value={value ?? ""} placeholder={placeholder} maxLength={maxLength} rows={multiline ? rows : undefined} onFocus={registrar} onChange={(e) => onChange(e.target.value)} />;
}

export function VarChips({ vars }) {
  return (
    <div className="row wrap" style={{ gap: 6 }} aria-label="Variáveis disponíveis">
      <span className="small faint">Variáveis (clique para inserir):</span>
      {vars.map((v) => (
        <button key={v.name} type="button" className="chip var" title={v.description ?? ""} onMouseDown={(e) => e.preventDefault()} onClick={() => ativo?.el?.isConnected ? ativo.inserir(`%${v.name}%`) : navigator.clipboard?.writeText(`%${v.name}%`)}>%{v.name}%</button>
      ))}
    </div>
  );
}

const EMOJIS = "⛏️ 💎 🗡️ 🏹 🛡️ 🔥 ⭐ 🎁 🛒 🧰 🏠 🌾 🎫 🤝 📢 🔒 ✅ ❌ 💡 🚨 🤔 🎉 👑 🚀 ✨ 📌 🧾 💰 🏆 🎮 📦 🔔 ❤️ 👮 🎬 📝 🔧 🪨 🧱".split(" ");

export function EmojiInput({ value, onChange, error }) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="dd">
      <div className="row" style={{ gap: 6 }}>
        <input className={`input ${error ? "err" : ""}`} placeholder="🧰 ou <:nome:id>" value={value ?? ""} onChange={(e) => onChange(e.target.value)} style={{ minWidth: 0 }} />
        <button type="button" className="iconbtn" style={{ width: 38, height: 38, flex: "none" }} aria-label="Escolher emoji" onClick={() => setAberto(!aberto)}>😀</button>
      </div>
      {aberto && <div className="dd-menu" style={{ padding: 8, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 4, left: "auto", minWidth: 270 }}>{EMOJIS.map((e) => <button key={e} type="button" className="iconbtn" style={{ width: 30, height: 30, fontSize: 17 }} onClick={() => { onChange(e); setAberto(false); }}>{e}</button>)}<button type="button" className="btn sm ghost" style={{ gridColumn: "span 8" }} onClick={() => { onChange(""); setAberto(false); }}>Sem emoji</button></div>}
    </div>
  );
}

export function ColorInput({ value, onChange, error }) {
  const ok = /^#[0-9a-f]{6}$/i.test(value ?? "");
  return (
    <div className="colorin">
      <input type="color" value={ok ? value : "#5865f2"} onChange={(e) => onChange(e.target.value)} aria-label="Escolher cor" />
      <input className={`input mono ${error ? "err" : ""}`} placeholder="#5865F2" value={value ?? ""} onChange={(e) => onChange(e.target.value)} maxLength={7} />
    </div>
  );
}

export function Section({ icon, title, badge, defaultOpen = true, children, actions }) {
  const [aberto, setAberto] = useState(defaultOpen);
  return (
    <div className={`sect ${aberto ? "open" : ""}`}>
      <div className="sect-h" onClick={() => setAberto(!aberto)}>{icon}<span>{title}</span>{badge}<span className="row" onClick={(e) => e.stopPropagation()}>{actions}</span><LuChevronDown className="chev" /></div>
      {aberto && <div className="sect-b">{children}</div>}
    </div>
  );
}

export const Toggle = ({ label, on, onChange }) => <div className="row"><Switch on={!!on} onChange={onChange} label={label} /><span>{label}</span></div>;
export { Field };
