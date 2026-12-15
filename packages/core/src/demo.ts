import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { dataDir, ensureDir } from "./paths";

export function prepareDemoProject(sourceDir: string): string {
  const dest = path.join(dataDir(), "demo", "borey-coffee");
  if (!fs.existsSync(dest)) {
    ensureDir(path.dirname(dest));
    fs.cpSync(sourceDir, dest, { recursive: true });
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: dest, encoding: "utf8", stdio: "pipe" });
    git("init", "-b", "main");
    git("add", "-A");
    git("-c", "user.name=Srok", "-c", "user.email=srok@local", "commit", "-m", "demo shop baseline");
  }
  return dest;
}
