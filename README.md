# 🐻‍❄️ Polav Dashboard

Site + painel de controle do Polav. **React** (front) + **funções serverless** (API) na **Vercel**, conversando com o bot (MagnoHost) através do **mesmo MongoDB**.

```
 Navegador ──► Vercel (site + /api) ──► MongoDB ◄── Bot (MagnoHost)
                    │                                   │
                    └──── Discord OAuth2 / REST ◄───────┘
```

* O **site grava** configurações, mensagens editadas e tarefas no MongoDB.
* O **bot lê** do MongoDB a cada ~8 s (só o que mudou) e executa as tarefas do site (publicar painel, enviar prévia…). **Sem reiniciar o bot.**
* O **bot publica** no banco o que ele realmente tem (comandos, mensagens padrão, sistemas, configurações). O site só mostra isso: nada é inventado no front-end.

## 1) Rodar local (modo demo — sem Discord nem Mongo)

```bash
npm install
npm run build
npm run dev          # abre http://localhost:3000  → entre por  /api/dev/login
```
O modo demo usa banco em memória, Discord simulado e os comandos reais do seu bot.

## 2) Criar/ajustar a aplicação no Discord
1. https://discord.com/developers/applications → sua aplicação do Polav.
2. **OAuth2 → Redirects**: adicione `https://SEU-SITE.vercel.app/api/auth/callback` (e `http://localhost:3000/api/auth/callback` para testes).
3. Copie **Client ID** e **Client Secret** (OAuth2) e o **Token** do bot (Bot).

## 3) MongoDB
Use o **mesmo** banco do bot. No Atlas: *Network Access → Add IP → 0.0.0.0/0* (a Vercel não tem IP fixo).

## 4) Deploy na Vercel
1. Suba esta pasta (`site/`) no seu repositório do GitHub (raiz do repo = esta pasta).
2. Vercel → **Add New → Project** → importe o repositório. O `vercel.json` já define build (`npm run build`) e saída (`dist`).
3. **Settings → Environment Variables**: preencha tudo do `.env.example` (`SITE_URL`, `DISCORD_*`, `SESSION_SECRET`, `MONGO_URI`, `SHOP_GUILD_ID`…).
4. **Deploy**. Depois, confira que a Redirect URL do passo 2 é exatamente `SITE_URL/api/auth/callback`.

## 5) Integração com o bot (MagnoHost)
Veja `../bot/INSTALAR-NO-BOT.md`. Resumo: copiar os arquivos, **reiniciar uma vez**, e procurar `[DASH] Integração com o Dashboard ativa` no console.

## Segurança (resumo)
* Login Discord (OAuth2 *code flow* com `state`); sessão em cookie **HttpOnly + Secure + SameSite**, **cifrada** (AES-256-GCM) — tokens nunca chegam ao navegador.
* Cada requisição ao painel **re-consulta no Discord** se o usuário é dono/administrador (ou tem cargo liberado) **daquele servidor** e se o Polav está lá.
* Toda mudança exige **token CSRF** + origem do próprio site; limite de requisições por usuário/IP.
* Mensagens: `customId`/`value` das interações vêm **sempre do padrão do bot** (o painel não consegue quebrar a lógica); limites do Discord são validados no backend.
* Canais/categorias/cargos salvos precisam existir **no servidor** (não dá para apontar para outro servidor).
* Operações destrutivas pedem confirmação; tudo vai para o **Histórico**.

## Estrutura
```
api/[...path].js        função única da API (Vercel)
server/                 handler, rotas, auth, sessão, guarda de autorização, Discord, banco
  lib/  routes/
shared/core.js          núcleo de templates (IGUAL ao do bot → npm run sync:core)
src/                    React: pages/, components/{ui,editor,layout}/, hooks/, lib/, styles/
scripts/                build (esbuild), dev (servidor demo), sync-core
tests/                  testes do backend e e2e no navegador
```

## Testes
```bash
npm test                       # backend (auth, CSRF, autorização, validação, trava de IDs, produtos…)
node tests/e2e.mjs             # navegador (precisa do Playwright; com o dev server rodando)
```

## Problemas comuns
| Sintoma | Causa provável |
|---|---|
| “Servidor sem configuração: …” | falta variável de ambiente na Vercel |
| Login volta com `?erro=` | Redirect URL diferente da cadastrada no Discord |
| “O bot ainda não publicou seu catálogo” | bot sem a integração (ou sem acesso ao mesmo `MONGO_URI`) |
| “Polav offline” | o bot não escreveu heartbeat nos últimos 2 min |
| Publicar painel não faz nada | bot offline ou sem permissão no canal (o erro aparece no modal) |
