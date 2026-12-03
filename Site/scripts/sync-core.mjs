// Mantém igual o núcleo de templates (shared/core.js) usado pelo site e pelo bot.
import fs from "node:fs";
const origem = new URL("../shared/core.js", import.meta.url);
const botDestino = process.argv[2];
console.log("núcleo do site:", origem.pathname);
if (botDestino) { fs.copyFileSync(origem, botDestino); console.log("copiado para", botDestino); }
else console.log("Dica: npm run sync:core -- ../bot/src/Dashboard/core.js");
