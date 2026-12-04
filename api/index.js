import handler from "../server/handler.js";

// Função única da API na Vercel. O vercel.json reescreve TODO /api/* para cá
// (a rota original chega em ?__p=). Não depende de "catch-all" do sistema de arquivos.
export default handler;
export const config = { maxDuration: 15 };
