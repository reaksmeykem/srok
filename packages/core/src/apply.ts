import fs from "node:fs";
import path from "node:path";
import type { Project } from "./types";
import { parseLocaleModule, renderLocaleModule } from "./localemodule";

export interface ApplyResult {
  file: string;
  written: number;
  skipped: number;
}

function setNested(target: Record<string, unknown>, key: string, value: string): void {
  const parts = key.split(".");
  let node = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (typeof node[part] !== "object" || node[part] === null) {
      node[part] = {};
    }
    node = node[part] as Record<string, unknown>;
  }
  node[parts[parts.length - 1]] = value;
}

export function applyTranslations(project: Project, targetLocale = "km"): ApplyResult {
  if (!project.scan?.localeFile) throw new Error("Project has no source locale file");
  const sourceFile = path.join(project.path, project.scan.localeFile);
  const sourceDir = path.dirname(sourceFile);
  const ext = path.extname(sourceFile).toLowerCase();
  const isModule = ext !== ".json";
  const outFile = path.join(sourceDir, `${targetLocale}${ext}`);

  const writtenKeys: string[] = [];
  const translations = new Map<string, string>();
  for (const entry of project.scan.keys) {
    const item = project.translations[entry.key];
    if (item?.translation) {
      translations.set(entry.key, item.translation);
      writtenKeys.push(entry.key);
    }
  }
  if (writtenKeys.length === 0) throw new Error("No translations to apply");

  fs.mkdirSync(sourceDir, { recursive: true });
  if (isModule) {
    // keep the source module's structure, comments and types; swap only the string values
    const src = fs.readFileSync(sourceFile, "utf8");
    const parsed = parseLocaleModule(src);
    if (!parsed.found) throw new Error(`Could not read exported strings from ${project.scan.localeFile}`);
    fs.writeFileSync(outFile, renderLocaleModule(src, translations, parsed), "utf8");
  } else {
    const output: Record<string, unknown> = {};
    for (const key of writtenKeys) setNested(output, key, translations.get(key)!);
    fs.writeFileSync(outFile, JSON.stringify(output, null, 2) + "\n", "utf8");
  }
  return {
    file: path.relative(project.path, outFile).replace(/\\/g, "/"),
    written: writtenKeys.length,
    skipped: project.scan.keys.length - writtenKeys.length,
  };
}
