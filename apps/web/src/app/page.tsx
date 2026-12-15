import path from "node:path";
import { listProjects, repoRoot } from "@srok/core";
import CreateProjectForm from "./CreateProjectForm";
import ProjectList from "./ProjectList";

export const dynamic = "force-dynamic";

export default function Home() {
  const projects = listProjects();
  const demoPath = path.join(repoRoot(), "fixtures", "demo-shop");
  return (
    <>
      <h1>Projects</h1>
      <p className="sub">Point Srok at a repo with a <span className="mono">locales/en.json</span> and let it do the rest.</p>
      <div className="card">
        <CreateProjectForm demoPath={demoPath} />
      </div>
      <ProjectList projects={projects.map((p) => ({ id: p.id, name: p.name, path: p.path, keys: p.scan?.keys.length ?? 0, translated: Object.values(p.translations).filter((t) => t.translation).length }))} />
    </>
  );
}
