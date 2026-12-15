import fs from "node:fs";
import path from "node:path";
import { ensureDir, evidenceDir } from "./paths";
import type { Project, RunReceipt } from "./types";

export function saveRunReceipt(project: Project, receipt: RunReceipt): string {
  const dir = evidenceDir();
  ensureDir(dir);
  const file = path.join(dir, `${receipt.startedAt.replace(/[:.]/g, "-")}-${project.id}.json`);
  fs.writeFileSync(file, JSON.stringify({ project: project.name, ...receipt }, null, 2) + "\n", "utf8");
  return path.relative(process.cwd(), file);
}

export function listRunReceipts(): string[] {
  const dir = evidenceDir();
  try {
    return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().reverse();
  } catch {
    return [];
  }
}
