import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_GLOSSARY,
  createProject,
  listProjects,
  loadProjectGlossary,
  mergeGlossary,
  prepareDemoProject,
  repoRoot,
  saveProject,
  scanProject,
} from "@srok/core";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ projects: listProjects() });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    let projectPath: string;
    let name: string;
    if (body.demo) {
      projectPath = prepareDemoProject(path.join(repoRoot(), "fixtures", "demo-shop"));
      const existing = listProjects().find((p) => p.path === projectPath);
      if (existing) return Response.json({ project: existing });
      name = "Borey Coffee (demo)";
    } else {
      if (!body.path || typeof body.path !== "string") throw new Error("path is required");
      projectPath = path.resolve(body.path);
      name = typeof body.name === "string" && body.name.trim() ? body.name.trim() : path.basename(projectPath);
    }
    if (!fs.existsSync(projectPath)) throw new Error(`Path does not exist: ${projectPath}`);
    const project = createProject(name, projectPath);
    project.scan = scanProject(project.path);
    project.glossary = mergeGlossary(DEFAULT_GLOSSARY, loadProjectGlossary(project.path));
    saveProject(project);
    return Response.json({ project });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
