import { useState } from "react";
import { applyVars, emojiToApi, hexToInt } from "../../../shared/core.js";
import { Markdown, markVars } from "./markdown.jsx";

/* Pré-visualização em tempo real, com a aparência do Discord. */
function Emoji({ valor }) {
  const e = emojiToApi(valor);
  if (!e) return null;
  return e.id ? <img className="ce" alt={e.name} src={`https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? "gif" : "png"}?size=48`} /> : <span>{e.name}</span>;
}

export function DiscordPreview({ template, vars = {}, bot = { name: "Polav", avatar: "/assets/polav-bear.png" } }) {
  const marcadas = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, markVars(v)]));
  const txt = (s) => applyVars(s ?? "", marcadas);
  const url = (s) => applyVars(s ?? "", vars);
  const [aberto, setAberto] = useState(null);

  const embeds = (template?.embeds ?? []).filter((e) => e.title || e.description || e.image || e.thumbnail || e.fields?.length || e.author?.name || e.footer?.text);
  const rows = template?.rows ?? [];

  return (
    <div className="dc" aria-label="Pré-visualização da mensagem">
      <div className="dc-msg">
        <img className="dc-av" src={bot.avatar} alt="" />
        <div className="dc-body">
          <div><span className="dc-name">{bot.name}</span><span className="dc-tag">APP</span><span className="dc-time">Hoje às 19:25</span></div>
          {(template?.content ?? "").trim() && <div className="dc-txt"><Markdown text={txt(template.content)} /></div>}

          {embeds.map((e, i) => (
            <div key={i} className="dc-embed" style={{ borderLeftColor: hexToInt(e.color) !== undefined ? e.color : "#1e1f22" }}>
              <div className="e-main">
                {e.thumbnail && <img className="e-thumb" alt="" src={url(e.thumbnail)} onError={(x) => (x.currentTarget.style.display = "none")} />}
                {e.author?.name && <div className="e-author">{e.author.iconUrl && <img alt="" src={url(e.author.iconUrl)} onError={(x) => (x.currentTarget.style.display = "none")} />}{txt(e.author.name).replace(/[\uE000\uE001]/g, "")}</div>}
                {e.title && <div className="e-title">{e.url ? <a href={url(e.url)} target="_blank" rel="noreferrer noopener" style={{ color: "#00a8fc" }}><Markdown text={txt(e.title)} /></a> : <Markdown text={txt(e.title)} />}</div>}
                {e.description && <div className="e-desc"><Markdown text={txt(e.description)} /></div>}
                {!!e.fields?.length && <div className="e-fields">{e.fields.filter((f) => f.name && f.value).map((f, j) => <div key={j} className={`e-field ${f.inline ? "inl" : ""}`}><div className="fn"><Markdown text={txt(f.name)} /></div><div className="fv"><Markdown text={txt(f.value)} /></div></div>)}</div>}
                {e.image && <img className="e-img" alt="" src={url(e.image)} onError={(x) => (x.currentTarget.style.display = "none")} />}
                {(e.footer?.text || e.timestamp) && <div className="e-foot">{e.footer?.iconUrl && <img alt="" src={url(e.footer.iconUrl)} onError={(x) => (x.currentTarget.style.display = "none")} />}<span>{[e.footer?.text && txt(e.footer.text).replace(/[\uE000\uE001]/g, ""), e.timestamp && "Hoje às 19:25"].filter(Boolean).join(" • ")}</span></div>}
              </div>
            </div>
          ))}

          {!!rows.length && (
            <div className="dc-rows">
              {rows.map((row, i) => (
                <div key={i} className="dc-row">
                  {row.components.map((c, j) => c.kind === "button" ? (
                    <span key={j} className={`dc-btn ${c.style} ${c.disabled ? "off" : ""}`}>{c.emoji && <Emoji valor={c.emoji} />}{txt(c.label).replace(/[\uE000\uE001]/g, "")}{c.style === "link" && " ↗"}</span>
                  ) : (
                    <div key={j} className="dc-sel">
                      <div className="dc-sel-b" onClick={() => setAberto(aberto === `${i}.${j}` ? null : `${i}.${j}`)}><span>{txt(c.placeholder || "Faça uma seleção").replace(/[\uE000\uE001]/g, "")}</span><span>⌄</span></div>
                      {aberto === `${i}.${j}` && (
                        <div className="dc-sel-m">
                          {c.kind === "string_select" ? (c.options ?? []).map((o) => <div key={o.value} className="dc-opt">{o.emoji && <Emoji valor={o.emoji} />}<div><div>{txt(o.label).replace(/[\uE000\uE001]/g, "")}</div>{o.description && <div className="od">{txt(o.description).replace(/[\uE000\uE001]/g, "")}</div>}</div></div>) : <div className="dc-opt od">O Discord mostra aqui a lista de {({ user_select: "usuários", role_select: "cargos", channel_select: "canais", mentionable_select: "usuários e cargos" })[c.kind]}.</div>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
