import fs from "node:fs";
import path from "node:path";
import type { Project } from "./types";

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
  const sourceDir = path.dirname(path.join(project.path, project.scan.localeFile));
  const outFile = path.join(sourceDir, `${targetLocale}.json`);

  const writtenKeys: string[] = [];
  const output: Record<string, unknown> = {};
  for (const entry of project.scan.keys) {
    const item = project.translations[entry.key];
    if (item?.translation) {
      setNested(output, entry.key, item.translation);
      writtenKeys.push(entry.key);
    }
  }
  if (writtenKeys.length === 0) throw new Error("No translations to apply");

  fs.mkdirSync(sourceDir, { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(output, null, 2) + "\n", "utf8");
  return {
    file: path.relative(project.path, outFile).replace(/\\/g, "/"),
    written: writtenKeys.length,
    skipped: project.scan.keys.length - writtenKeys.length,
  };
}
