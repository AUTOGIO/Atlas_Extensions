import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const staticFiles = [
  ["manifest.json", "dist/manifest.json"],
  ["src/styles/overlay.css", "dist/styles/overlay.css"],
];

for (const [from, to] of staticFiles) {
  mkdirSync(dirname(join(root, to)), { recursive: true });
  copyFileSync(join(root, from), join(root, to));
}

const manifestPath = join(root, "dist", "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
manifest.version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

console.log("Copied static assets to dist/");
