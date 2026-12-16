import fs from "node:fs";
import path from "node:path";
import type { HardcodedString, KeyEntry, KhmerSetup, ScanResult } from "./types";
import { isModuleLocaleFile, parseLocaleModule } from "./localemodule";

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build", "out", "vendor",
  ".turbo", ".cache", "coverage", ".svelte-kit", "bun",
]);

const LOCALE_DIR_NAMES = new Set(["locales", "messages", "i18n", "lang", "translations"]);
const SOURCE_EXT = new Set([".tsx", ".jsx", ".ts", ".js", ".vue", ".svelte"]);

function walk(dir: string, depth: number, visit: (file: string) => void): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      if (depth <= 0) continue;
      walk(full, depth - 1, visit);
    } else if (entry.isFile()) {
      visit(full);
    }
  }
}

export function detectFramework(projectPath: string): string {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(projectPath, "package.json"), "utf8"));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    if (deps.next) return "nextjs";
    if (deps.nuxt) return "nuxt";
    if (deps.react) return "react";
    if (deps.vue) return "vue";
    if (deps.svelte) return "svelte";
    if (deps.express || deps.fastify) return "node-server";
  } catch {
    // no package.json
  }
  return "unknown";
}

function findLocaleFile(projectPath: string): string | null {
  const candidates: string[] = [];
  walk(projectPath, 5, (file) => {
    const dir = path.basename(path.dirname(file));
    const base = path.basename(file).toLowerCase();
    if (!LOCALE_DIR_NAMES.has(dir)) return;
    if (base === "en.json" || isModuleLocaleFile(base)) candidates.push(file);
  });
  if (candidates.length === 0) return null;
  // prefer JSON when both exist; otherwise the shortest path wins
  candidates.sort((a, b) => {
    const aj = a.toLowerCase().endsWith(".json") ? 0 : 1;
    const bj = b.toLowerCase().endsWith(".json") ? 0 : 1;
    return aj - bj || a.length - b.length;
  });
  return candidates[0];
}

function flatten(obj: Record<string, unknown>, prefix: string): KeyEntry[] {
  const out: KeyEntry[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") {
      out.push({ key, source: v, section: prefix || k });
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      out.push(...flatten(v as Record<string, unknown>, key));
    }
  }
  return out;
}

const JSX_TEXT_RE = />([^<>{}]{2,120})</g;
const ATTR_RE = /\b(placeholder|title|aria-label|alt|label)=["']([^"'>{}]{2,120})["']/g;

function looksLikeUiText(text: string): boolean {
  const t = text.trim();
  if (t.length < 2) return false;
  if (!/[a-zA-Z]/.test(t)) return false;
  if (/^https?:\/\//i.test(t)) return false;
  if (/^[a-z0-9-_:./\s]+$/i.test(t) && !/\s/.test(t)) return false; // className-ish token
  if (/^[-–—•|]+$/.test(t)) return false;
  return /[a-zA-Z]{2,}/.test(t);
}

function scanHardcoded(projectPath: string): HardcodedString[] {
  const found: HardcodedString[] = [];
  const seen = new Set<string>();
  walk(projectPath, 6, (file) => {
    if (!SOURCE_EXT.has(path.extname(file))) return;
    if (file.includes(`${path.sep}components${path.sep}ui${path.sep}`)) return;
    let content: string;
    try {
      content = fs.readFileSync(file, "utf8");
    } catch {
      return;
    }
    if (content.length > 400_000) return;
    const rel = path.relative(projectPath, file).replace(/\\/g, "/");
    for (const re of [JSX_TEXT_RE, ATTR_RE]) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(content)) !== null) {
        const text = (re === ATTR_RE ? m[2] : m[1]).trim().replace(/\s+/g, " ");
        if (!looksLikeUiText(text)) continue;
        const line = content.slice(0, m.index).split("\n").length;
        const dedupe = `${rel}:${text}`;
        if (seen.has(dedupe)) continue;
        seen.add(dedupe);
        found.push({ file: rel, line, text });
        if (found.length >= 300) return;
      }
    }
  });
  return found;
}

const CSS_EXT = new Set([".css", ".scss", ".sass", ".less"]);
const KHMER_FONT_RE = /font-family\s*:[^;}]*(khmer|kantumruy|hanuman|moul|battambang|suwannaphum)/i;
const UNITLESS_LINE_HEIGHT_RE = /line-height\s*:\s*([0-9]*\.?[0-9]+)\s*(?:!important\s*)?[;}]/gi;

function scanKhmerSetup(projectPath: string): KhmerSetup {
  let webfont = false;
  let tightLineHeight = false;
  walk(projectPath, 6, (file) => {
    if (!CSS_EXT.has(path.extname(file).toLowerCase())) return;
    let content: string;
    try {
      content = fs.readFileSync(file, "utf8");
    } catch {
      return;
    }
    if (content.length > 400_000) return;
    if (KHMER_FONT_RE.test(content)) webfont = true;
    UNITLESS_LINE_HEIGHT_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = UNITLESS_LINE_HEIGHT_RE.exec(content)) !== null) {
      if (parseFloat(m[1]) <= 1.3) tightLineHeight = true;
    }
  });
  return { webfont, tightLineHeight };
}

export function scanProject(projectPath: string): ScanResult {
  const framework = detectFramework(projectPath);
  const localeFile = findLocaleFile(projectPath);
  const keys: KeyEntry[] = [];
  if (localeFile) {
    const raw = fs.readFileSync(localeFile, "utf8");
    if (localeFile.toLowerCase().endsWith(".json")) {
      keys.push(...flatten(JSON.parse(raw), ""));
    } else {
      keys.push(...parseLocaleModule(raw).entries);
    }
  }
  const hardcoded = scanHardcoded(projectPath);
  return {
    framework,
    localeFile: localeFile ? path.relative(projectPath, localeFile).replace(/\\/g, "/") : "",
    keys,
    hardcoded,
    khmerSetup: scanKhmerSetup(projectPath),
    scannedAt: new Date().toISOString(),
  };
}
