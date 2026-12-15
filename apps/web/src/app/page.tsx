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
      <section className="hero">
        <div className="eyebrow">Fireworks Ultra-fast Buildathon</div>
        <h1>
          Localize your app into <span className="khmer">ខ្មែរ</span>.
        </h1>
        <p className="hero-sub">
          Point Srok at a repo with a <span className="mono">locales/en.json</span> — or an{" "}
          <span className="mono">en.ts</span> module — and it scans, translates, checks, and exports a
          reviewed Khmer branch.
        </p>
      </section>
      <div className="card">
        <CreateProjectForm demoPath={demoPath} />
      </div>
      <h2>Projects</h2>
      <ProjectList
        projects={projects.map((p) => ({
          id: p.id,
          name: p.name,
          path: p.path,
          framework: p.scan?.framework ?? "unknown",
          keys: p.scan?.keys.length ?? 0,
          translated: Object.values(p.translations).filter((t) => t.translation).length,
        }))}
      />
    </>
  );
}
