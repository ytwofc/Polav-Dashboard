import handler from "../server/handler.js";

// Função única da API na Vercel (todas as rotas /api/*).
export default handler;
export const config = { maxDuration: 15 };
