import { useState } from "react";
import { LuImage, LuMegaphone, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { DashLayout } from "../components/layout/DashLayout.jsx";
import { EmojiInput } from "../components/editor/controls.jsx";
import { Alert, Badge, Button, Card, Confirm, Empty, Field, Modal, PageLoad, Spinner, Switch, Tabs } from "../components/ui/ui.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useGuild } from "../hooks/useGuild.jsx";
import { useToast } from "../hooks/useToast.jsx";
import { api } from "../lib/api.js";
import { brl } from "../lib/format.js";
import { runJob } from "../lib/jobs.js";

// reduz a imagem no navegador (limite da API: 3 MB)
function lerImagem(arquivo) {
  return new Promise((ok, falha) => {
    const img = new Image(); const url = URL.createObjectURL(arquivo);
    img.onload = () => { const e = Math.min(1, 1280 / img.width); const c = document.createElement("canvas"); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL(arquivo.type === "image/png" ? "image/png" : "image/jpeg", 0.88)); };
    img.onerror = () => falha(new Error("Não consegui ler essa imagem.")); img.src = url;
  });
}
const vazio = (cat) => ({ nome: "", preco: "", emoji: "", tipo: "unidade", quantidade: 1, obs: "", imagemData: null, imagemUrl: "", _cat: cat });

export default function Kits() {
  const { gid } = useGuild();
  const toast = useToast();
  const [cat, setCat] = useState("kits");
  const { data, error, loading, reload } = useAsync(() => api(`/guilds/${gid}/products?categoria=${cat}`), [gid, cat]);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [anuncio, setAnuncio] = useState(false);

  const abrir = (item) => setForm(item ? { id: item._id, nome: item.nome, preco: (item.precoCentavos / 100).toFixed(2).replace(".", ","), emoji: item.emoji ?? "", tipo: item.tipo ?? "unidade", quantidade: item.quantidade ?? 1, obs: item.obs ?? "", imagemData: null, imagemUrl: item.imagemUrl ?? "", hasImage: item.hasImage, _cat: cat } : vazio(cat));
  async function salvar() {
    setBusy(true); setMsg(null);
    try {
      const corpo = { categoria: cat, nome: form.nome, preco: form.preco, emoji: form.emoji, ...(cat === "personalizado" ? { tipo: form.tipo, quantidade: form.quantidade } : { obs: form.obs, ...(form.imagemData ? { imagemData: form.imagemData } : form.imagemUrl && !form.id ? { imagemUrl: form.imagemUrl } : {}) }) };
      await api(form.id ? `/guilds/${gid}/products/${form.id}` : `/guilds/${gid}/products`, { method: form.id ? "PATCH" : "POST", body: corpo });
      toast(form.id ? "Item atualizado!" : "Item criado!"); setForm(null); reload();
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  }
  async function alternar(i, ativo) { try { await api(`/guilds/${gid}/products/${i._id}`, { method: "PATCH", body: { ativo } }); reload(); } catch (e) { toast(e.message, "bad"); } }
  async function divulgar() { setAnuncio(true); try { await runJob(gid, "refresh_kits_channel"); toast("Canal de kits atualizado!"); } catch (e) { toast(e.message, "bad"); } finally { setAnuncio(false); } }

  return (
    <DashLayout title="Kits">
      <div className="page-title"><div><h1>Kits da loja</h1><p>Os mesmos produtos do <code className="chip">/add item</code> e <code className="chip">/del item</code>, agora no painel. A ordem na loja é sempre pelo menor preço.</p></div>
        <div className="row wrap">{cat === "kits" && <Button variant="ghost" onClick={divulgar} disabled={anuncio}>{anuncio ? <Spinner /> : <LuMegaphone />} Atualizar canal de kits</Button>}<Button variant="primary" onClick={() => abrir(null)}><LuPlus /> Novo item</Button></div></div>
      <Tabs tabs={[["kits", "Kits"], ["personalizado", "Kit personalizado"]]} value={cat} onChange={setCat} />
      <div style={{ marginTop: 16 }}>
        {error && <Alert tone="bad">{error.message}</Alert>}
        {loading && !data ? <PageLoad /> : !data?.items.length ? <Empty icon="🧰" title="Nada cadastrado ainda">Clique em “Novo item” para começar.</Empty> : (
          <Card>{cat === "kits" && <div className="small faint" style={{ marginBottom: 8 }}>{data.items.length}/{data.limit} kits (limite dos menus do Discord)</div>}
            <table className="tbl"><thead><tr><th>Item</th><th>Preço</th>{cat === "personalizado" && <th>Vendido em</th>}<th style={{ width: 70 }}>Ativo</th><th style={{ width: 100 }} /></tr></thead>
              <tbody>{data.items.map((i) => (
                <tr key={i._id} style={{ opacity: i.ativo === false ? 0.55 : 1 }}>
                  <td><div className="row">{cat === "kits" && (i.hasImage ? <img alt="" src={`/api/guilds/${gid}/products/${i._id}/image`} width="54" height="38" style={{ objectFit: "cover", borderRadius: 6 }} /> : i.imagemUrl ? <img alt="" src={i.imagemUrl} width="54" height="38" style={{ objectFit: "cover", borderRadius: 6 }} onError={(e) => (e.currentTarget.style.display = "none")} /> : <span className="gico" style={{ width: 54, height: 38 }}><LuImage /></span>)}<span style={{ fontSize: 20 }}>{i.emoji}</span><b>{i.nome}</b>{i.obs && <Badge>{i.obs}</Badge>}</div></td>
                  <td><b>{brl(i.precoCentavos)}</b></td>
                  {cat === "personalizado" && <td>{i.quantidade} {i.tipo === "pack" ? "pack(s)" : "unidade(s)"}</td>}
                  <td><Switch on={i.ativo !== false} onChange={(v) => alternar(i, v)} label="Ativo" /></td>
                  <td><div className="row" style={{ justifyContent: "flex-end" }}><button className="iconbtn" aria-label="Editar" onClick={() => abrir(i)}><LuPencil size={14} /></button><button className="iconbtn bad" aria-label="Remover" onClick={() => setDel(i)}><LuTrash2 size={14} /></button></div></td>
                </tr>))}</tbody></table></Card>)}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)}>
        {form && <>
          <h3>{form.id ? "Editar" : "Novo"} {cat === "kits" ? "kit" : "item personalizado"}</h3>
          <div className="col" style={{ margin: "14px 0" }}>
            <Field label="Nome"><input className="input" value={form.nome} maxLength={50} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></Field>
            <div className="two"><Field label={cat === "kits" ? "Preço (R$)" : "Preço por pack/unidade (R$)"}><input className="input" placeholder="5,00" value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} /></Field><Field label="Emoji do menu"><EmojiInput value={form.emoji} onChange={(v) => setForm({ ...form, emoji: v })} /></Field></div>
            {cat === "personalizado" ? <div className="two"><Field label="Tipo"><select className="select" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}><option value="unidade">Unidade</option><option value="pack">Pack</option></select></Field><Field label="Quantidade do pack / por unidade"><input className="input" type="number" min={1} max={9999} value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: Number(e.target.value) })} /></Field></div> : (
              <>
                <Field label="Observação no menu (opcional)"><input className="input" placeholder="ex.: por pack" maxLength={30} value={form.obs} onChange={(e) => setForm({ ...form, obs: e.target.value })} /></Field>
                <Field label="Imagem do kit" hint="PNG, JPG, WEBP ou GIF. Reduzida automaticamente (máx. 3 MB)."><input className="input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setForm({ ...form, imagemData: await lerImagem(f) }); } catch (x) { setMsg(x.message); } }} />
                  {(form.imagemData || (form.id && form.hasImage)) && <img alt="" src={form.imagemData ?? `/api/guilds/${gid}/products/${form.id}/image`} style={{ maxHeight: 110, borderRadius: 8, marginTop: 6 }} />}</Field>
              </>)}
            {msg && <Alert tone="bad">{msg}</Alert>}
          </div>
          <div className="row" style={{ justifyContent: "flex-end" }}><Button variant="ghost" onClick={() => setForm(null)}>Cancelar</Button><Button variant="primary" disabled={busy} onClick={salvar}>{busy ? <Spinner /> : "Salvar"}</Button></div>
        </>}
      </Modal>
      <Confirm open={!!del} danger title={`Remover “${del?.nome}”?`} confirmLabel="Remover" onClose={() => setDel(null)} onConfirm={async () => { try { await api(`/guilds/${gid}/products/${del._id}`, { method: "DELETE" }); toast("Item removido."); setDel(null); reload(); } catch (e) { toast(e.message, "bad"); } }}>O item some da loja e dos menus. Isso não pode ser desfeito (para só esconder, desative-o).</Confirm>
    </DashLayout>
  );
}
