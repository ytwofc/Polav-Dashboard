import { LandingFoot, LandingNav, useInvite } from "./Landing.jsx";
import { Link } from "../lib/router.jsx";

const BLOCOS = [
  ["🛒", "Loja com Pix automático", "Os jogadores abrem um pedido, escolhem o kit ou VIP, informam o nick e recebem um Pix com QR Code. Quando o pagamento é aprovado, o painel atualiza sozinho, o VIP é ativado automaticamente e a equipe é avisada para entregar kits.", ["Kits e Kit personalizado com cálculo automático", "VIP com cargo e duração de 30 dias", "Confirmação automática pelo Mercado Pago", "Divulgação automática dos kits e meta mensal"]],
  ["🎫", "Sistemas de tickets", "Cada tipo de atendimento tem seu próprio fluxo: Central de Ajuda, Suporte, Seja Staff, Parcerias (normal e Plus), Divulgação de vídeos e Produtos e Serviços.", ["Canais privados com permissões corretas", "Botões de fechar e transcrição", "Nome do canal e categoria personalizáveis", "Textos, embeds, botões e menus editáveis"]],
  ["🎁", "Sorteios", "Crie sorteios com /sorteio: botão de participar com contador, lista de participantes, cargo obrigatório opcional e peso extra para VIPs.", ["Tempo em segundos, minutos, horas ou dias", "Vários vencedores", "Mensagem de resultado personalizável"]],
  ["🧩", "Dashboard", "O centro de controle do Polav. Escolha o servidor, ative ou desative sistemas, edite cada mensagem com pré-visualização em tempo real e gerencie comandos e kits.", ["Login seguro com Discord", "Só administradores (ou cargos liberados) acessam", "Histórico de quem alterou o quê", "As mudanças valem em segundos, sem reiniciar o bot"]],
];

export default function About() {
  const invite = useInvite();
  return (
    <div className="land">
      <LandingNav />
      <section className="section" style={{ paddingTop: 50 }}>
        <h2>Conheça o Polav</h2>
        <p className="lead">Um bot completo para servidores de Minecraft. Estes são os principais sistemas:</p>
        {BLOCOS.map(([emoji, t, d, lista], i) => (
          <div key={t} className="about-block">
            <div className="txt"><h3>{emoji} {t}</h3><p style={{ color: "#fff", fontWeight: 600 }}>{d}</p></div>
            <div className="card"><ul>{lista.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
        ))}
        <div className="hero-btns" style={{ justifyContent: "center", marginTop: 30 }}>
          <a className="btn primary lg" href={invite} target="_blank" rel="noreferrer">+ Adicionar ao Discord</a>
          <Link to="/dashboard" className="btn amethyst lg">Painel de Controle</Link>
        </div>
      </section>
      <LandingFoot />
    </div>
  );
}
