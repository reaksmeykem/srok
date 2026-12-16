export type Severity = "info" | "warn" | "error";

export interface HardcodedString {
  file: string;
  line: number;
  text: string;
}

export interface KeyEntry {
  key: string;
  source: string;
  section: string;
}

export interface KhmerSetup {
  webfont: boolean;
  tightLineHeight: boolean;
}

export interface ScanResult {
  framework: string;
  localeFile: string;
  keys: KeyEntry[];
  hardcoded: HardcodedString[];
  khmerSetup: KhmerSetup;
  scannedAt: string;
}

export interface GlossaryEntry {
  term: string;
  translation: string;
  doNotTranslate?: boolean;
  note?: string;
}

export interface Glossary {
  targetLocale: string;
  tone: string;
  entries: GlossaryEntry[];
}

export interface QaFlag {
  code:
    | "untranslated"
    | "no-khmer"
    | "overflow-risk"
    | "glossary-missing"
    | "khmer-space"
    | "missing-zwsp"
    | "mixed-digits";
  severity: Severity;
  message: string;
}

export interface TranslationItem {
  key: string;
  source: string;
  translation: string;
  status: "draft" | "approved" | "failed";
  model?: string;
  latencyMs?: number;
  qa: QaFlag[];
  edited?: boolean;
}

export interface BatchReceipt {
  model: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  strings: number;
  ok: boolean;
  error?: string;
}

export interface RunReceipt {
  id: string;
  startedAt: string;
  finishedAt: string;
  modelRequested: string;
  batches: BatchReceipt[];
  totals: {
    strings: number;
    promptTokens: number;
    completionTokens: number;
    latencyMs: number;
  };
}

export interface Project {
  id: string;
  name: string;
  path: string;
  createdAt: string;
  scan?: ScanResult;
  glossary: Glossary;
  translations: Record<string, TranslationItem>;
  runs: RunReceipt[];
  appliedAt?: string;
  exportedAt?: string;
  exportedBranch?: string;
  exportedPrUrl?: string;
}

export interface TranslateResult {
  project: Project;
  receipt: RunReceipt;
}
