import { Component } from "react";

// Se algo inesperado quebrar a tela, mostra uma mensagem amigável em vez de uma página em branco.
export class ErrorBoundary extends Component {
  state = { erro: null };
  static getDerivedStateFromError(erro) { return { erro }; }
  componentDidCatch(erro) { console.error("[ui]", erro); }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
        <div className="card" style={{ maxWidth: 460 }}>
          <div style={{ fontSize: 46 }}>🐻‍❄️💥</div>
          <h2>Ops, algo deu errado</h2>
          <p className="muted">Não foi possível mostrar esta página. Suas alterações salvas continuam seguras.</p>
          <p className="small faint mono">{String(this.state.erro?.message ?? this.state.erro).slice(0, 160)}</p>
          <button className="btn primary" onClick={() => location.reload()}>Recarregar</button>
        </div>
      </div>
    );
  }
}
