import path from "node:path";
import {
  DEFAULT_GLOSSARY,
  applyTranslations,
  createProject,
  loadProjectGlossary,
  listProjects,
  mergeGlossary,
  prepareDemoProject,
  repoRoot,
  runQa,
  saveRunReceipt,
  scanProject,
  saveProject,
  translateProject,
} from "../packages/core/src/index";

async function main() {
  const limit = Number(process.argv[2] ?? 5);
  const demoPath = prepareDemoProject(path.join(repoRoot(), "fixtures", "demo-shop"));
  const existing = listProjects().find((p) => p.path === demoPath);
  let project = existing ?? createProject("Borey Coffee (smoke)", demoPath);
  project.scan = scanProject(project.path);
  project.glossary = mergeGlossary(DEFAULT_GLOSSARY, loadProjectGlossary(project.path));
  console.log(`scan: framework=${project.scan.framework} keys=${project.scan.keys.length} hardcoded=${project.scan.hardcoded.length}`);

  const { project: translated, receipt } = await translateProject(project, { limit });
  project = runQa(translated);
  saveProject(project);
  saveRunReceipt(project, receipt);
  console.log(`translate: batches=${receipt.batches.length} models=${[...new Set(receipt.batches.map((b) => b.model))].join(",")} tokens=${receipt.totals.promptTokens}/${receipt.totals.completionTokens} latency=${receipt.totals.latencyMs}ms`);

  const applied = applyTranslations(project, "km");
  console.log(`apply: ${applied.file} (${applied.written} keys)`);

  const samples = Object.values(project.translations)
    .filter((t) => t.translation)
    .slice(0, limit);
  for (const s of samples) {
    console.log(`  ${s.key}: "${s.source}" -> "${s.translation}" [${s.model}, flags=${s.qa.map((f) => f.code).join(",") || "none"}]`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
