// Bundles the demo into one HTML file for williamblake.dev, which serves its fonts and images.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const at = (path) => new URL(path, import.meta.url);
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(at("main.js"))],
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  write: false,
});
const script = outputFiles[0].text.replaceAll("</script", "<\\/script");

// The bundle contains these packages, so their licences go with it.
const licences = await Promise.all(
  ["isncsci", "zod"].map(async (name) => `${name}\n\n${await readFile(at(`../node_modules/${name}/LICENSE`), "utf8")}`),
);
const page = (await readFile(at("index.html"), "utf8"))
  .replace("/*SCRIPT*/", () => script)
  .concat(`<!--\nThis page includes the following packages.\n\n${licences.join("\n\n")}\n-->\n`);

await mkdir(at("dist/"), { recursive: true });
await writeFile(at("dist/index.html"), page);
console.log(`demo/dist/index.html, ${Math.round(page.length / 1024)} KB`);
