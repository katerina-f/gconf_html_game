import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

let levelsSrc = readFileSync(join(root, "src/levels.js"), "utf8");
levelsSrc = levelsSrc.replace(/export const LEVELS/g, "const LEVELS");

let logicSrc = readFileSync(join(root, "src/game-logic.js"), "utf8");
logicSrc = logicSrc
  .replace(/^import \{ LEVELS \} from "\.\/levels\.js";\s*\n\s*export \{ LEVELS \} from "\.\/levels\.js";\s*\n\s*/m, "")
  .replace(/^export function /gm, "function ")
  .replace(/^export const /gm, "const ");

logicSrc = logicSrc.replace(
  "memoryChains.progress.v1",
  "memoryChains.demo.progress.v1"
);

let mainSrc = readFileSync(join(root, "src/main.js"), "utf8");
mainSrc = mainSrc.replace(/^import[\s\S]*?from "\.\/game-logic\.js";\s*\n\s*/m, "");

const indexHtml = readFileSync(join(root, "index.html"), "utf8");

const bundle = `  <script>\n${levelsSrc}\n${logicSrc}\n${mainSrc}\n  </script>`;

const marker =
  /<!-- game-loader: при npm run build-demo эта секция заменяется в demo\.html на встроенный бандл -->[\s\S]*<\/html>\s*$/m;

if (!marker.test(indexHtml)) {
  console.error("В index.html не найден маркер game-loader — сборка demo остановлена.");
  process.exit(1);
}

const htmlOut = indexHtml
  .replace("<title>Memory Chains</title>", "<title>Memory Chains — демо</title>")
  .replace(
    "<h1>Memory Chains</h1>",
    "<h1>Memory Chains</h1>\n  <p class=\"sub demo-badge\">Демо: один HTML-файл · 15 уровней. Полная версия с модулями — <code>index.html</code> + папка <code>src/</code>.</p>"
  )
  .replace(marker, `${bundle}\n</body>\n</html>\n`);

writeFileSync(join(root, "demo.html"), htmlOut, "utf8");
console.log("Записан demo.html");
