import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { Project } from "./types";

export interface ExportResult {
  branch: string;
  commit: string;
  files: string[];
  hasRemote: boolean;
  prHint: string;
}

function git(projectPath: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: projectPath, encoding: "utf8" }).trim();
}

export function exportBranch(project: Project, files: string[], targetLocale = "km"): ExportResult {
  if (!fs.existsSync(path.join(project.path, ".git"))) {
    throw new Error("Target repo is not a git repository");
  }
  const existing = git(project.path, "branch", "--list", `srok/${targetLocale}`);
  const branch = existing ? `srok/${targetLocale}-${Date.now().toString(36)}` : `srok/${targetLocale}`;
  let identity: string[] = [];
  try {
    git(project.path, "config", "user.name");
  } catch {
    identity = ["-c", "user.name=Srok", "-c", "user.email=srok@local"];
  }
  git(project.path, "checkout", "-b", branch);
  for (const file of files) git(project.path, "add", "--", file);
  const commit = git(
    project.path,
    ...identity,
    "commit",
    "-m",
    `feat(i18n): add ${targetLocale} translations via Srok\n\n${files.length} file(s) translated with Fireworks Nexus. Run receipts in Srok evidence dir.`,
  );
  const hasRemote = git(project.path, "remote").length > 0;
  const prHint = hasRemote
    ? `git push -u origin ${branch} && gh pr create --fill`
    : `Add a remote, then: git push -u origin ${branch}`;
  return { branch, commit: commit.split("\n")[0], files, hasRemote, prHint };
}
