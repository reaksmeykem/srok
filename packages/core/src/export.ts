import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Project } from "./types";

export interface ExportResult {
  branch: string;
  commit: string;
  files: string[];
  hasRemote: boolean;
  prHint: string;
}

export interface PrResult {
  url: string;
}

function git(projectPath: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd: projectPath, encoding: "utf8" }).trim();
}

function prBody(project: Project, result: ExportResult): string {
  const run = project.runs[project.runs.length - 1];
  const lines = [
    `Adds ${project.glossary.targetLocale} translations generated with Srok.`,
    "",
    `- Target repo: \`${path.basename(project.path)}\``,
    `- Files: ${result.files.map((f) => `\`${f}\``).join(", ")}`,
  ];
  if (run) {
    const served = [...new Set(run.batches.map((b) => b.model).filter(Boolean))];
    lines.push(
      `- Model requested: \`${run.modelRequested}\` (served: ${served.map((m) => `\`${m}\``).join(", ") || "—"})`,
      `- Strings: ${run.totals.strings} · tokens: ${run.totals.promptTokens} in / ${run.totals.completionTokens} out · latency: ${(run.totals.latencyMs / 1000).toFixed(1)}s`,
      `- Run receipt: \`evidence/runs/${run.id}.json\``,
    );
  }
  lines.push("", "Generated with [Srok](https://github.com/reaksmeykem/srok).");
  return lines.join("\n");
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

export function openPullRequest(project: Project, result: ExportResult): PrResult {
  if (!result.hasRemote) throw new Error("No git remote on the target repo");
  git(project.path, "push", "-u", "origin", result.branch);
  const bodyFile = path.join(os.tmpdir(), `srok-pr-${project.id}.md`);
  fs.writeFileSync(bodyFile, prBody(project, result), "utf8");
  try {
    const url = execFileSync(
      "gh",
      [
        "pr",
        "create",
        "--head",
        result.branch,
        "--title",
        `feat(i18n): add ${project.glossary.targetLocale} translations via Srok`,
        "--body-file",
        bodyFile,
      ],
      { cwd: project.path, encoding: "utf8", shell: true },
    ).trim();
    const link = url.split(/\s+/).find((part) => part.startsWith("https://"));
    if (!link) throw new Error(`gh did not return a PR URL: ${url}`);
    return { url: link };
  } finally {
    fs.rmSync(bodyFile, { force: true });
  }
}
