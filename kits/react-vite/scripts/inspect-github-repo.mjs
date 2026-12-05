#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const API = "https://api.github.com";
const USER_AGENT = "ADES-GitHub-Repository-Inspector";

export function detectTechStack(packageJson = {}) {
  const deps = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
    ...packageJson.peerDependencies,
  };
  const has = (name) => Object.hasOwn(deps, name);
  if (has("next")) return { framework: "Next.js", class: "framework-specific React application", runtime: "Node.js/server-aware" };
  if (has("astro")) return { framework: "Astro", class: "framework-specific application", runtime: "Astro build/runtime" };
  if (has("nuxt")) return { framework: "Nuxt", class: "framework-specific Vue application", runtime: "Nuxt build/runtime" };
  if (has("svelte") || has("@sveltejs/kit")) return { framework: has("@sveltejs/kit") ? "SvelteKit" : "Svelte", class: "framework-specific application", runtime: "Svelte build/runtime" };
  if (has("vue")) return { framework: "Vue", class: "framework-specific frontend", runtime: "Vite or repository-defined bundler" };
  if (has("@angular/core")) return { framework: "Angular", class: "framework-specific application", runtime: "Angular CLI/build" };
  if (has("react") && has("vite")) return { framework: "React + Vite", class: "potentially compatible React component source; inspect imports before reuse", runtime: "Vite client" };
  if (has("react")) return { framework: "React", class: "React source; bundler/router compatibility must be checked", runtime: "repository-defined" };
  if (has("vite")) return { framework: "Vite", class: "Vite frontend; inspect framework and entrypoints", runtime: "Vite client" };
  return { framework: "Not detected from root package.json", class: "unknown or non-package repository; inspect files manually", runtime: "not verified" };
}

export function selectSourcePaths(paths, limit = 35) {
  const ignored = /(^|\/)(node_modules|dist|build|coverage|\.next|\.astro|\.git|vendor|playwright-report|test-results)(\/|$)/i;
  const extensions = /\.(tsx?|jsx?|vue|svelte|astro|css|scss)$/i;
  const scored = paths
    .filter((path) => extensions.test(path) && !ignored.test(path))
    .map((path) => {
      const parts = path.toLowerCase().split("/");
      let score = 0;
      if (parts.some((part) => ["components", "component", "ui", "blocks", "widgets"].includes(part))) score += 40;
      if (parts.some((part) => ["src", "app", "lib", "packages"].includes(part))) score += 15;
      if (/\.(tsx|jsx|vue|svelte|astro)$/.test(path)) score += 10;
      if (/index\.(tsx|jsx|ts|js)$/.test(path)) score += 2;
      if (/(test|spec|stories)\./i.test(path)) score -= 12;
      return { path, score };
    })
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));
  return scored.slice(0, limit).map(({ path, score }) => ({ path, score }));
}

async function githubJson(url) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": USER_AGENT,
    },
  });
  if (!response.ok) {
    const detail = await response.text();
    if (response.status === 403 || response.status === 429) {
      throw new Error("GitHub API rate limit or access restriction. Retry later; no token is configured or required by this helper.");
    }
    throw new Error(`GitHub API returned ${response.status}: ${detail.slice(0, 400)}`);
  }
  return response.json();
}

async function rawText(owner, name, sha, path, limit = 16_000) {
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const url = `https://raw.githubusercontent.com/${owner}/${name}/${sha}/${encodedPath}`;
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) return null;
  return (await response.text()).slice(0, limit);
}

function findRootFile(paths, matcher) {
  return paths.find((path) => !path.includes("/") && matcher.test(path)) ?? null;
}

function toMarkdown({ slug, ref, repository, commit, tree, paths, packageJson, readmePath, licensePath, licenseText }) {
  const stack = detectTechStack(packageJson ?? {});
  const lockfiles = paths.filter((path) =>
    /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|composer\.lock|Cargo\.lock|poetry\.lock|uv\.lock|Gemfile\.lock)$/i.test(path),
  );
  const sourceCandidates = selectSourcePaths(paths);
  const dependencies = Object.keys({
    ...packageJson?.dependencies,
    ...packageJson?.devDependencies,
    ...packageJson?.peerDependencies,
  }).sort();
  const scripts = Object.entries(packageJson?.scripts ?? {});
  const lines = [
    `# ADES GitHub Repository Inspection — ${slug}`,
    "",
    `- Repository: ${repository.html_url}`,
    `- Requested ref: ${ref}`,
    `- Exact resolved commit: \`${commit.sha}\``,
    `- Default branch: ${repository.default_branch}`,
    `- Last updated: ${repository.updated_at}`,
    `- Public visibility: ${repository.private ? "No (private; unauthenticated inspection may be incomplete)" : "Yes"}`,
    `- Recursive tree truncated: ${tree.truncated ? "Yes — candidate list may be incomplete" : "No"}`,
    "",
    "## License and reuse gate",
    `- GitHub-detected license: ${repository.license?.spdx_id ?? "NOT_RECOGNIZED"}`,
    `- License file inspected: ${licensePath ?? "NOT_FOUND"}`,
    "",
    licenseText ? "License-file excerpt (first 16,000 characters):" : "No license file text was retrieved. Treat source code as LEARN-ONLY until the exact applicable license and notices are verified.",
    licenseText ? "```text\n" + licenseText + "\n```" : "",
    "",
    "A repository-level license does not automatically settle separately licensed assets, fonts, icons, packages or individual files. Review NOTICE and per-file terms before commercial reuse.",
    "",
    "## Runtime and framework",
    `- Detected framework: ${stack.framework}`,
    `- Classification: ${stack.class}`,
    `- Runtime/build: ${stack.runtime}`,
    `- package.json: ${packageJson ? "found at root" : "not found at root"}`,
    `- README: ${readmePath ?? "not found"}`,
    `- Lockfiles: ${lockfiles.length ? lockfiles.join(", ") : "none detected"}`,
    "",
    "### Package scripts",
    ...(scripts.length ? scripts.map(([key, value]) => `- \`${key}\`: \`${value}\``) : ["- No root package scripts detected."]),
    "",
    "### Direct dependencies",
    ...(dependencies.length ? dependencies.map((name) => `- ${name}`) : ["- No root dependencies detected."]),
    "",
    "## Likely component/source entrypoints",
    ...(sourceCandidates.length ? sourceCandidates.map(({ path, score }) => `- \`${path}\` (heuristic relevance: ${score})`) : ["- No candidate source files matched the supported extensions."]),
    "",
    "## ADES disposition — NOT YET APPROVED",
    "- This helper inspected metadata and file paths only. It did not install dependencies, execute scripts, verify runtime behavior, copy code or grant reuse rights.",
    "- Inspect the exact candidate files and their imports, tests, assets, package scripts, install hooks and dependency tree in an isolated workspace.",
    "- Decide REUSE / ADAPT / LEARN-ONLY / REJECT only after confirming the applicable license, required notices, project framework compatibility, accessibility and behavior.",
    "- If the project is framework-specific, run it in its native isolated environment or port only the independently reusable pattern. Do not migrate a healthy client project just to consume one component.",
    "",
    "Generated by ADES React + Vite Implementation Kit. No GitHub API token is used; public unauthenticated API rate limits apply.",
  ];
  return lines.join("\n");
}

export async function inspectRepository(slug, ref = null) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(slug)) {
    throw new Error("Repository must be supplied as owner/name.");
  }
  const [owner, name] = slug.split("/");
  const repository = await githubJson(`${API}/repos/${owner}/${name}`);
  const selectedRef = ref || repository.default_branch;
  const commit = await githubJson(`${API}/repos/${owner}/${name}/commits/${encodeURIComponent(selectedRef)}`);
  const tree = await githubJson(`${API}/repos/${owner}/${name}/git/trees/${commit.sha}?recursive=1`);
  const paths = tree.tree.filter((entry) => entry.type === "blob").map((entry) => entry.path);
  const packagePath = findRootFile(paths, /^package\.json$/i);
  const readmePath = findRootFile(paths, /^readme(?:\.md|\.rst|\.txt)?$/i)
    ?? paths.find((path) => /^readme(?:\.md|\.rst|\.txt)?$/i.test(path));
  const licensePath = findRootFile(paths, /^(license|licence|copying)(\..*)?$/i);
  const packageText = packagePath ? await rawText(owner, name, commit.sha, packagePath) : null;
  const licenseText = licensePath ? await rawText(owner, name, commit.sha, licensePath) : null;
  let packageJson = null;
  if (packageText) {
    try { packageJson = JSON.parse(packageText); }
    catch { throw new Error("Root package.json was retrieved but is not valid JSON."); }
  }
  const report = toMarkdown({
    slug, ref: selectedRef, repository, commit, tree, paths, packageJson,
    readmePath, licensePath, licenseText,
  });
  return { report, commit: commit.sha, pathCount: paths.length, stack: detectTechStack(packageJson ?? {}) };
}

async function main() {
  const slug = process.argv[2];
  const ref = process.argv[3] ?? null;
  if (!slug) {
    console.error("Usage: node scripts/inspect-github-repo.mjs owner/repo [ref]");
    process.exitCode = 2;
    return;
  }
  try {
    const result = await inspectRepository(slug, ref);
    const safeName = slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    const output = `ades-repo-inspection-${safeName}.md`;
    await writeFile(output, result.report, "utf8");
    console.log(`Inspected ${slug} @ ${result.commit}`);
    console.log(`Stack: ${result.stack.framework} — ${result.stack.class}`);
    console.log(`Source paths inventoried: ${result.pathCount}`);
    console.log(`Report: ${output}`);
    console.log("No dependencies were installed and no repository scripts were executed.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
