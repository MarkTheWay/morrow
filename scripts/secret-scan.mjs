#!/usr/bin/env node
/**
 * Fails the build when a credential-shaped string is committed.
 * It never prints the match itself, only the pattern and the location.
 */
import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative, extname } from "node:path";

const ROOT = process.cwd();
const ROOTS = ["src", "public", "docs", "tests", "scripts", "worker"];
const ROOT_FILES = [
  ".dev.vars.example",
  ".env.example",
  ".gitignore",
  "CLAUDE.md",
  "index.html",
  "package.json",
  "playwright.config.ts",
  "tsconfig.json",
  "tsconfig.app.json",
  "tsconfig.node.json",
  "tsconfig.worker.json",
  "vite.config.ts",
  "wrangler.jsonc",
];
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "test-results", ".review", ".opencode"]);
const TEXT = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".html",
  ".md",
  ".txt",
  ".yml",
  ".yaml",
  ".svg",
  ".example",
]);

const PATTERNS = [
  ["OpenAI-style key", /sk-[A-Za-z0-9_-]{20,}/g],
  ["GitHub token", /gh[pousr]_[A-Za-z0-9]{20,}/g],
  ["AWS access key", /AKIA[0-9A-Z]{16}/g],
  ["Slack token", /xox[baprs]-[A-Za-z0-9-]{10,}/g],
  ["Google API key", /AIza[0-9A-Za-z_-]{35}/g],
  ["Private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ["Bearer token", /Bearer\s+[A-Za-z0-9._-]{20,}/g],
  ["URL with credentials", /https?:\/\/[^/\s:@]+:[^/\s@]+@/g],
];

const findings = [];

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) await walk(join(dir, entry.name));
      continue;
    }
    if (!entry.isFile()) continue;
    if (!TEXT.has(extname(entry.name))) continue;
    await scan(join(dir, entry.name));
  }
}

async function scan(path) {
  let text;
  try {
    const info = await stat(path);
    if (info.size > 2_000_000) return;
    text = await readFile(path, "utf8");
  } catch {
    return;
  }
  const lines = text.split(/\r?\n/);
  for (const [label, pattern] of PATTERNS) {
    for (let index = 0; index < lines.length; index += 1) {
      pattern.lastIndex = 0;
      if (pattern.test(lines[index])) {
        findings.push({ label, file: relative(ROOT, path), line: index + 1 });
      }
    }
  }
}

for (const dir of ROOTS) await walk(join(ROOT, dir));
for (const file of ROOT_FILES) await scan(join(ROOT, file));

if (findings.length) {
  for (const finding of findings) {
    console.error(`[secret-scan] ${finding.label} at ${finding.file}:${finding.line}`);
  }
  console.error(`[secret-scan] ${findings.length} possible secret(s) found. Remove them before shipping.`);
  process.exit(1);
}

console.log("[secret-scan] clean: no credential-shaped strings in the shipped tree.");
