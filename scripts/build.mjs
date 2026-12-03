// Build do front-end (React) com esbuild → dist/ (a Vercel serve dist/ e roda api/ como funções).
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(raiz, "dist");
const dev = process.argv.includes("--dev");

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "assets"), { recursive: true });

const r = await build({
  entryPoints: [path.join(raiz, "src/main.jsx")],
  bundle: true, minify: !dev, sourcemap: dev, format: "esm", target: "es2020",
  outdir: path.join(dist, "assets"), entryNames: "app-[hash]", loader: { ".svg": "dataurl", ".png": "dataurl", ".jpg": "dataurl" },
  external: ["/assets/*"], jsx: "automatic", define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"' }, metafile: true, logLevel: "warning",
});

const saidas = Object.keys(r.metafile.outputs).map((f) => path.basename(f));
const js = saidas.find((f) => f.endsWith(".js")), css = saidas.find((f) => f.endsWith(".css"));

// arquivos estáticos (imagens, favicon…)
const pub = path.join(raiz, "public");
(function copiar(de, para) {
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    const a = path.join(de, e.name), b = path.join(para, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copiar(a, b); } else fs.copyFileSync(a, b);
  }
})(pub, dist);

const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8")
  .replace("%CSS%", css ? `<link rel="stylesheet" href="/assets/${css}">` : "")
  .replace("%JS%", `<script type="module" src="/assets/${js}"></script>`);
fs.writeFileSync(path.join(dist, "index.html"), html);
console.log(`✓ build ok → dist/  (${js}${css ? ", " + css : ""})`);
