import fs from "node:fs";
import path from "node:path";
import type { Glossary, GlossaryEntry } from "./types";

export const DEFAULT_GLOSSARY: Glossary = {
  targetLocale: "km",
  tone: "formal, polite customer-facing register (សូម… / អរគុណ…)",
  entries: [
    { term: "order", translation: "ការកម្ម៉ង់" },
    { term: "checkout", translation: "គិតលុយ" },
    { term: "cart", translation: "កន្ត្រក" },
    { term: "menu", translation: "មឺនុយ", doNotTranslate: true, note: "commonly kept in Latin in Cambodia" },
    { term: "iced", translation: "ទឹកកក" },
    { term: "delivery", translation: "ដឹកជញ្ជូន" },
    { term: "total", translation: "សរុប" },
    { term: "sign in", translation: "ចូលគណនី" },
    { term: "sign out", translation: "ចេញពីគណនី" },
    { term: "settings", translation: "ការកំណត់" },
  ],
};

export function mergeGlossary(base: Glossary, extra: GlossaryEntry[]): Glossary {
  const byTerm = new Map(base.entries.map((e) => [e.term.toLowerCase(), e]));
  for (const e of extra) byTerm.set(e.term.toLowerCase(), e);
  return { ...base, entries: [...byTerm.values()] };
}

export function loadProjectGlossary(projectPath: string): GlossaryEntry[] {
  const file = path.join(projectPath, "srok.glossary.json");
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    if (Array.isArray(raw.entries)) return raw.entries as GlossaryEntry[];
  } catch {
    // optional file
  }
  return [];
}
