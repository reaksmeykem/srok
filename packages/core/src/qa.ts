import {
  hasMixedDigits,
  hasSpaceInsideKhmer,
  hasZwsp,
  khmerLetterCount,
  khmerRatio,
  visualLength,
} from "./khmer";
import type { Glossary, Project, QaFlag, TranslationItem } from "./types";

const OVERFLOW_RATIO = 2.6;
const LONG_KHMER_WITHOUT_ZWSP = 24;

export function checkItem(item: TranslationItem, glossary: Glossary): QaFlag[] {
  const flags: QaFlag[] = [];
  const dnt = glossary.entries.filter((e) => e.doNotTranslate).map((e) => e.term.toLowerCase());

  if (item.translation === item.source && /[a-zA-Z]{3,}/.test(item.source)) {
    const isDnt = dnt.some((t) => item.source.toLowerCase().includes(t));
    if (!isDnt) {
      flags.push({ code: "untranslated", severity: "error", message: "Identical to source (not translated)" });
    }
  }

  if (item.translation && khmerRatio(item.translation) < 0.4) {
    const isDnt = dnt.some((t) => item.source.toLowerCase().includes(t));
    if (!isDnt) {
      flags.push({ code: "no-khmer", severity: "warn", message: "Little or no Khmer script in translation" });
    }
  }

  const ratio = visualLength(item.translation) / Math.max(visualLength(item.source), 1);
  if (item.source.length >= 8 && ratio > OVERFLOW_RATIO) {
    flags.push({
      code: "overflow-risk",
      severity: "warn",
      message: `Translation is ${ratio.toFixed(1)}× wider than source — may overflow buttons/labels`,
    });
  }

  if (item.translation) {
    if (hasSpaceInsideKhmer(item.translation)) {
      flags.push({
        code: "khmer-space",
        severity: "warn",
        message: "Space between Khmer words — use ZWSP (U+200B) or no break",
      });
    }
    if (khmerLetterCount(item.translation) >= LONG_KHMER_WITHOUT_ZWSP && !hasZwsp(item.translation)) {
      flags.push({
        code: "missing-zwsp",
        severity: "info",
        message: "Long Khmer string with no ZWSP break points — may wrap mid-word",
      });
    }
    if (hasMixedDigits(item.translation)) {
      flags.push({
        code: "mixed-digits",
        severity: "warn",
        message: "Mixed Khmer (០-៩) and Arabic (0-9) digits",
      });
    }
  }

  for (const entry of glossary.entries) {
    if (entry.doNotTranslate) continue;
    const sourceHas = item.source.toLowerCase().includes(entry.term.toLowerCase());
    const translationHas = entry.translation
      .split(/[/,、]/)
      .some((t) => item.translation.includes(t.trim()));
    if (sourceHas && !translationHas) {
      flags.push({
        code: "glossary-missing",
        severity: "warn",
        message: `Glossary: "${entry.term}" should appear as ${entry.translation}`,
      });
    }
  }

  return flags;
}

export function runQa(project: Project): Project {
  const translations: Record<string, TranslationItem> = {};
  for (const [key, item] of Object.entries(project.translations)) {
    translations[key] = { ...item, qa: item.translation ? checkItem(item, project.glossary) : item.qa };
  }
  return { ...project, translations };
}

export function missingKeys(project: Project): string[] {
  if (!project.scan) return [];
  return project.scan.keys.filter((k) => !project.translations[k.key]?.translation).map((k) => k.key);
}
