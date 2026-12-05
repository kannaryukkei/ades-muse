import test from "node:test";
import assert from "node:assert/strict";
import { detectTechStack, selectSourcePaths } from "./inspect-github-repo.mjs";

test("detects framework-specific runtimes before generic React/Vite", () => {
  assert.equal(detectTechStack({ dependencies: { next: "x", react: "x", vite: "x" } }).framework, "Next.js");
  assert.equal(detectTechStack({ dependencies: { astro: "x", react: "x" } }).framework, "Astro");
  assert.equal(detectTechStack({ dependencies: { vue: "x", vite: "x" } }).framework, "Vue");
});

test("recognizes compatible React + Vite projects without promising arbitrary repo compatibility", () => {
  const result = detectTechStack({ dependencies: { react: "x", vite: "x" } });
  assert.equal(result.framework, "React + Vite");
  assert.match(result.class, /inspect imports before reuse|potentially compatible/i);
});

test("ranks reusable component paths and ignores generated bundles", () => {
  const paths = [
    "dist/assets/index.js",
    "src/components/ui/button.tsx",
    "src/pages/index.tsx",
    "node_modules/react/index.js",
    "packages/blocks/hero.tsx",
  ];
  const selected = selectSourcePaths(paths);
  assert.deepEqual(selected.map((item) => item.path), [
    "packages/blocks/hero.tsx",
    "src/components/ui/button.tsx",
    "src/pages/index.tsx",
  ]);
});

test("caps source path output and handles repositories without source candidates", () => {
  assert.equal(selectSourcePaths(Array.from({ length: 50 }, (_, i) => `src/components/item-${i}.tsx`)).length, 35);
  assert.deepEqual(selectSourcePaths(["README.md", "LICENSE", "dist/bundle.js"]), []);
});
