// Turns the built demo into a page that works away from williamblake.dev, for the Hugging Face Space.
// Copy archivo.woff2, newsreader.woff2, jetbrains-mono.woff2 and line-start.png from the site next to it.
import { mkdir, readFile, writeFile } from "node:fs/promises";

const at = (path) => new URL(path, import.meta.url);
const page = (await readFile(at("dist/index.html"), "utf8"))
  .replaceAll("/isncsci/archivo.woff2", "archivo.woff2")
  .replaceAll("/isncsci/newsreader.woff2", "newsreader.woff2")
  .replaceAll("/isncsci/jetbrains-mono.woff2", "jetbrains-mono.woff2")
  .replaceAll("/light/line-start.png", "line-start.png")
  // A Space is shown in a frame, so links to the site open in a new tab.
  .replace(/<a ([^>]*)href="(\/[^"]*)"/g, '<a $1target="_blank" rel="noopener" href="https://williamblake.dev$2"')
  .replace(/<a href="https:\/\/github/g, '<a target="_blank" rel="noopener" href="https://github');

const left = page.match(/(?:href|src)="\/[^"]*"|url\(\/[^)]*\)/g);
if (left) throw new Error(`Still points at the site: ${left.join(", ")}`);

await mkdir(at("dist/space/"), { recursive: true });
await writeFile(at("dist/space/index.html"), page);
console.log("demo/dist/space/index.html");
