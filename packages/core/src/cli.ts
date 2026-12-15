import path from "node:path";
import process from "node:process";
import { applyTranslations } from "./apply";
import { saveRunReceipt } from "./evidence";
import { loadProjectGlossary, mergeGlossary, DEFAULT_GLOSSARY } from "./glossary";
import { runQa } from "./qa";
import { scanProject } from "./scanner";
import { createProject, getProject, listProjects, saveProject } from "./store";
import { translateProject } from "./translate";
import { exportBranch } from "./export";
import type { Project } from "./types";

async function main(): Promise<void> {
  const [command, target] = process.argv.slice(2);
  if (!command || !target) {
    console.log(`Usage: srok <scan|translate|apply|export> <path-to-repo> [--limit N] [--model M]`);
    process.exit(1);
  }
  const flags = new Map<string, string>();
  const rest = process.argv.slice(4);
  for (let i = 0; i < rest.length; i += 2) flags.set(rest[i].replace(/^--/, ""), rest[i + 1]);

  let project: Project | undefined;
  const existing = listProjects().find((p) => p.path === path.resolve(target));
  project = existing ?? createProject(target.split(/[\\/]/).pop() ?? "project", target);

  if (command === "scan") {
    project.scan = scanProject(target);
    project.glossary = mergeGlossary(DEFAULT_GLOSSARY, loadProjectGlossary(target));
    saveProject(project);
    console.log(`framework=${project.scan.framework} locale=${project.scan.localeFile} keys=${project.scan.keys.length} hardcoded=${project.scan.hardcoded.length}`);
    return;
  }
  if (!project.scan) {
    project.scan = scanProject(target);
    project.glossary = mergeGlossary(DEFAULT_GLOSSARY, loadProjectGlossary(target));
  }
  if (command === "translate") {
    const { project: updated, receipt } = await translateProject(project, {
      limit: flags.has("limit") ? Number(flags.get("limit")) : undefined,
      model: flags.get("model"),
    });
    const qaProject = runQa(updated);
    saveProject(qaProject);
    const evidence = saveRunReceipt(qaProject, receipt);
    console.log(`translated=${Object.values(updated.translations).filter((t) => t.translation).length}/${updated.scan?.keys.length} batches=${receipt.batches.length} models=${[...new Set(receipt.batches.map((b) => b.model))].join(",")} evidence=${evidence}`);
    return;
  }
  if (command === "apply") {
    project = runQa(project);
    const result = applyTranslations(project, flags.get("locale") ?? "km");
    project.appliedAt = new Date().toISOString();
    saveProject(project);
    console.log(`wrote ${result.file} (${result.written} keys, ${result.skipped} skipped)`);
    return;
  }
  if (command === "export") {
    const locale = flags.get("locale") ?? "km";
    const result = exportBranch(project, [`locales/${locale}.json`], locale);
    project.exportedAt = new Date().toISOString();
    project.exportedBranch = result.branch;
    saveProject(project);
    console.log(`branch=${result.branch} commit=${result.commit}`);
    console.log(`next: ${result.prHint}`);
    return;
  }
  if (command === "show") {
    const p = getProject(project.id);
    console.log(JSON.stringify(p, null, 2));
    return;
  }
  console.log(`Unknown command: ${command}`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
