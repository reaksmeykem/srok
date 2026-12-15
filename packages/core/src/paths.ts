import fs from "node:fs";
import os from "node:os";
import path from "node:path";

let cachedRoot: string | null = null;

export function repoRoot(): string {
  if (cachedRoot) return cachedRoot;
  if (process.env.SROK_ROOT) {
    cachedRoot = path.resolve(process.env.SROK_ROOT);
    return cachedRoot;
  }
  let dir = process.cwd();
  for (let i = 0; i < 8; i++) {
    const pkg = path.join(dir, "package.json");
    if (fs.existsSync(pkg)) {
      try {
        const json = JSON.parse(fs.readFileSync(pkg, "utf8"));
        if (json.name === "srok") {
          cachedRoot = dir;
          return dir;
        }
      } catch {
        // keep walking
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  cachedRoot = process.cwd();
  return cachedRoot;
}

export function dataDir(): string {
  return process.env.SROK_DATA_DIR ?? path.join(os.homedir(), ".srok");
}

export function evidenceDir(): string {
  return process.env.SROK_EVIDENCE_DIR ?? path.join(repoRoot(), "evidence", "runs");
}

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}
