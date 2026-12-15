import type { BatchReceipt, Glossary, KeyEntry, Project, RunReceipt, TranslationItem } from "./types";

const DEFAULT_BASE_URL = "https://api.fireworks.ai/inference/v1";
const DEFAULT_MODEL = "auto";
const BATCH_SIZE = 20;
const MAX_SOURCE_CHARS_PER_BATCH = 2400;

export interface TranslateOptions {
  model?: string;
  baseUrl?: string;
  apiKey?: string;
  limit?: number;
}

function config(): { baseUrl: string; model: string; apiKey: string } {
  const apiKey = process.env.SROK_FIREWORKS_KEY ?? process.env.FIREWORKS_API_KEY ?? "";
  if (!apiKey) {
    throw new Error(
      "No Fireworks API key. Set FIREWORKS_API_KEY (or SROK_FIREWORKS_KEY) to the key from your Nexus dashboard.",
    );
  }
  return {
    baseUrl: process.env.SROK_BASE_URL ?? DEFAULT_BASE_URL,
    model: process.env.SROK_MODEL ?? DEFAULT_MODEL,
    apiKey,
  };
}

function systemPrompt(glossary: Glossary): string {
  const dnt = glossary.entries.filter((e) => e.doNotTranslate).map((e) => e.term);
  const terms = glossary.entries
    .filter((e) => !e.doNotTranslate)
    .map((e) => `${e.term} → ${e.translation}`);
  return [
    "You are a professional Khmer (Cambodian) localizer for software UI strings.",
    `Tone: ${glossary.tone}.`,
    "Rules:",
    "1. Translate for a Cambodian end user; natural, concise, UI-appropriate Khmer.",
    "2. Keep placeholders like {name} and {count} exactly as-is.",
    "3. Keep technical tokens unchanged: product codes, URLs, emails, HTML tags, brand names.",
    dnt.length ? `4. Never translate these terms: ${dnt.join(", ")}.` : "",
    terms.length ? `5. Use these approved term translations:\n${terms.join("\n")}` : "",
    "Output: ONLY a JSON object mapping each input key to its Khmer translation. No markdown fences, no commentary, no extra keys.",
  ]
    .filter(Boolean)
    .join("\n");
}

function chunkKeys(keys: KeyEntry[]): KeyEntry[][] {
  const batches: KeyEntry[][] = [];
  let current: KeyEntry[] = [];
  let chars = 0;
  for (const key of keys) {
    if (current.length >= BATCH_SIZE || (current.length > 0 && chars + key.source.length > MAX_SOURCE_CHARS_PER_BATCH)) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push(key);
    chars += key.source.length;
  }
  if (current.length) batches.push(current);
  return batches;
}

interface ChatResponse {
  model: string;
  choices: { message: { content: string } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

async function callModel(
  cfg: { baseUrl: string; model: string; apiKey: string },
  system: string,
  user: string,
): Promise<ChatResponse> {
  const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.2,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Fireworks API ${res.status}: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as ChatResponse;
}

function parseJsonMap(content: string): Record<string, string> {
  let text = content.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("no JSON object in response");
  const parsed = JSON.parse(text.slice(start, end + 1));
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("response is not an object");
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

export async function translateProject(
  project: Project,
  options: TranslateOptions = {},
): Promise<{ project: Project; receipt: RunReceipt }> {
  if (!project.scan) throw new Error("Project has not been scanned yet");
  const cfg = {
    baseUrl: options.baseUrl ?? config().baseUrl,
    model: options.model ?? config().model,
    apiKey: options.apiKey ?? config().apiKey,
  };
  const cache = new Map(Object.entries(project.translations).map(([k, v]) => [k, v.translation]));
  let pending = project.scan.keys.filter((k) => k.source !== cache.get(k.key));
  if (options.limit && options.limit > 0) pending = pending.slice(0, options.limit);

  const started = new Date();
  const batches: BatchReceipt[] = [];
  const newItems: Record<string, TranslationItem> = {};

  for (const batch of chunkKeys(pending)) {
    const user = JSON.stringify(Object.fromEntries(batch.map((k) => [k.key, k.source])));
    const t0 = Date.now();
    let receipt: BatchReceipt;
    let map: Record<string, string>;
    try {
      const response = await callModel(cfg, systemPrompt(project.glossary), user);
      map = parseJsonMap(response.choices[0]?.message?.content ?? "");
      receipt = {
        model: response.model,
        latencyMs: Date.now() - t0,
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        strings: batch.length,
        ok: true,
      };
    } catch (err) {
      // one retry with a stricter instruction, then give up on the batch
      try {
        const response = await callModel(
          cfg,
          systemPrompt(project.glossary) + "\nCRITICAL: your previous reply was not valid JSON. Reply with ONLY the JSON object, nothing else.",
          user,
        );
        map = parseJsonMap(response.choices[0]?.message?.content ?? "");
        receipt = {
          model: response.model,
          latencyMs: Date.now() - t0,
          promptTokens: response.usage?.prompt_tokens ?? 0,
          completionTokens: response.usage?.completion_tokens ?? 0,
          strings: batch.length,
          ok: true,
        };
      } catch (err2) {
        receipt = {
          model: cfg.model,
          latencyMs: Date.now() - t0,
          promptTokens: 0,
          completionTokens: 0,
          strings: batch.length,
          ok: false,
          error: err2 instanceof Error ? err2.message : String(err2),
        };
        map = {};
        void err;
      }
    }
    batches.push(receipt);
    for (const entry of batch) {
      const translation = map[entry.key];
      const existing = project.translations[entry.key];
      if (typeof translation === "string" && translation.length > 0) {
        newItems[entry.key] = {
          key: entry.key,
          source: entry.source,
          translation,
          status: "draft",
          model: receipt.model,
          latencyMs: receipt.latencyMs,
          qa: existing?.qa ?? [],
        };
      } else if (existing) {
        newItems[entry.key] = { ...existing, status: "failed" };
      } else {
        newItems[entry.key] = {
          key: entry.key,
          source: entry.source,
          translation: "",
          status: "failed",
          qa: [],
        };
      }
    }
  }

  const receipt: RunReceipt = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    startedAt: started.toISOString(),
    finishedAt: new Date().toISOString(),
    modelRequested: cfg.model,
    batches,
    totals: {
      strings: batches.reduce((s, b) => s + b.strings, 0),
      promptTokens: batches.reduce((s, b) => s + b.promptTokens, 0),
      completionTokens: batches.reduce((s, b) => s + b.completionTokens, 0),
      latencyMs: batches.reduce((s, b) => s + b.latencyMs, 0),
    },
  };

  const updated: Project = {
    ...project,
    translations: { ...project.translations, ...newItems },
    runs: [...project.runs, receipt],
  };
  return { project: updated, receipt };
}
