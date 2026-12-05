import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";

const html = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
const assetsUrl = new URL("../dist/assets/", import.meta.url);
const assets = await readdir(assetsUrl);

assert.match(html, /<title>ADES \/ Interface Fieldnotes<\/title>/, "production page title exists");
assert.match(html, /name="robots" content="noindex,nofollow"/, "kit preview is not indexable");
assert.match(html, /name="description"/, "description metadata exists");
assert.ok(assets.some((file) => file.endsWith(".js")), "JavaScript bundle exists");
assert.ok(assets.some((file) => file.endsWith(".css")), "CSS bundle exists");

for (const file of assets) {
  await access(new URL(`../dist/assets/${file}`, import.meta.url));
}

console.log(`Build output verified: ${assets.length} assets.`);
