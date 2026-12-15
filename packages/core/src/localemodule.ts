import type { KeyEntry } from "./types";

export const MODULE_LOCALE_EXT = new Set([".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs", ".cjs"]);

export function isModuleLocaleFile(file: string): boolean {
  const base = file.slice(file.lastIndexOf("/") + 1).toLowerCase();
  return /^en\.(ts|tsx|js|jsx|mts|mjs|cjs)$/.test(base);
}

export interface LocaleModule {
  entries: KeyEntry[];
  values: Map<string, { start: number; end: number }>;
  found: boolean;
}

function isIdentStart(c: string): boolean {
  return /[A-Za-z_$]/.test(c);
}

function isIdentChar(c: string): boolean {
  return /[A-Za-z0-9_$]/.test(c);
}

function skipWs(src: string, i: number): number {
  for (;;) {
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (src[i] === "/" && src[i + 1] === "*") {
      const close = src.indexOf("*/", i + 2);
      i = close === -1 ? src.length : close + 2;
      continue;
    }
    return i;
  }
}

function readString(src: string, i: number): { value: string; end: number } | null {
  const quote = src[i];
  if (quote !== '"' && quote !== "'" && quote !== "`") return null;
  let out = "";
  let j = i + 1;
  while (j < src.length) {
    const c = src[j];
    if (c === "\\") {
      const next = src[j + 1];
      out += next === "n" ? "\n" : next === "t" ? "\t" : next ?? "";
      j += 2;
      continue;
    }
    if (c === quote) return { value: out, end: j + 1 };
    if (quote === "`" && c === "$" && src[j + 1] === "{") return null; // interpolated
    out += c;
    j++;
  }
  return null;
}

function skipExpression(src: string, i: number): number {
  let depth = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") {
      const s = readString(src, i);
      i = s ? s.end : i + 1;
      continue;
    }
    if (c === "(" || c === "[" || c === "{") depth++;
    else if (c === ")" || c === "]" || c === "}") {
      if (depth === 0) return i;
      depth--;
    } else if (c === "," && depth === 0) return i;
    i++;
  }
  return i;
}

function parseObject(
  src: string,
  start: number,
  prefix: string,
  out: { entries: KeyEntry[]; values: Map<string, { start: number; end: number }> },
): number {
  let i = start + 1;
  for (;;) {
    i = skipWs(src, i);
    if (i >= src.length) return i;
    if (src[i] === "}") return i + 1;
    if (src[i] === ",") {
      i++;
      continue;
    }
    if (src[i] === "." && src[i + 1] === "." && src[i + 2] === ".") {
      i = skipExpression(src, i + 3);
      continue;
    }

    let key: string | null = null;
    if (src[i] === '"' || src[i] === "'" || src[i] === "`") {
      const s = readString(src, i);
      if (!s) return i;
      key = s.value;
      i = s.end;
    } else if (isIdentStart(src[i]) || /[0-9]/.test(src[i])) {
      const from = i;
      while (i < src.length && (isIdentChar(src[i]) || /[0-9]/.test(src[i]))) i++;
      key = src.slice(from, i);
    } else {
      i = skipExpression(src, i);
      continue;
    }

    i = skipWs(src, i);
    if (src[i] !== ":") {
      i = skipExpression(src, i);
      continue;
    }
    i = skipWs(src, i + 1);
    const path = prefix ? `${prefix}.${key}` : key;

    if (src[i] === "{") {
      i = parseObject(src, i, path, out);
      continue;
    }
    if (src[i] === '"' || src[i] === "'" || src[i] === "`") {
      const s = readString(src, i);
      if (s) {
        out.entries.push({ key: path, source: s.value, section: prefix || key });
        out.values.set(path, { start: i, end: s.end });
        i = s.end;
        continue;
      }
    }
    i = skipExpression(src, i);
  }
}

function findExportAnchor(src: string): number {
  const m = /export\s+default\s+/.exec(src);
  if (m) {
    let i = skipWs(src, m.index + m[0].length);
    if (src[i] === "{") return i;
    if (isIdentStart(src[i])) {
      const from = i;
      while (i < src.length && isIdentChar(src[i])) i++;
      const name = src.slice(from, i);
      const decl = new RegExp(`(?:const|let|var)\\s+${name.replace(/[$]/g, "\\$")}\\b[^=]*=`).exec(src);
      if (decl) {
        const j = skipWs(src, decl.index + decl[0].length);
        if (src[j] === "{") return j;
      }
    }
  }
  const cjs = /module\.exports\s*=\s*/.exec(src);
  if (cjs) {
    const j = skipWs(src, cjs.index + cjs[0].length);
    if (src[j] === "{") return j;
  }
  return -1;
}

export function parseLocaleModule(src: string): LocaleModule {
  const out = { entries: [] as KeyEntry[], values: new Map<string, { start: number; end: number }>() };
  const anchor = findExportAnchor(src);
  if (anchor === -1) return { ...out, found: false };
  parseObject(src, anchor, "", out);
  return { ...out, found: out.entries.length > 0 };
}

export function renderLocaleModule(
  src: string,
  translations: Map<string, string>,
  parsed: LocaleModule,
): string {
  const spans = [...parsed.values.entries()]
    .filter(([key]) => translations.has(key))
    .sort((a, b) => b[1].start - a[1].start);
  let text = src;
  for (const [key, span] of spans) {
    text = text.slice(0, span.start) + JSON.stringify(translations.get(key)) + text.slice(span.end);
  }
  return text;
}
