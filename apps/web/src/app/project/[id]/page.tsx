import { getProject, missingKeys } from "@srok/core";
import { notFound } from "next/navigation";
import ActionsBar from "./ActionsBar";
import GlossaryEditor from "./GlossaryEditor";
import Pipeline from "./Pipeline";
import ReceiptsPanel from "./ReceiptsPanel";
import StringsTable from "./StringsTable";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  const keys = project.scan?.keys ?? [];
  const translated = keys.filter((k) => project.translations[k.key]?.translation).length;
  const flagged = Object.values(project.translations).filter((t) => t.qa.some((f) => f.severity !== "info")).length;
  const approved = Object.values(project.translations).filter((t) => t.status === "approved").length;
  const missing = missingKeys(project);

  const items = keys.map((k) => {
    const item = project.translations[k.key];
    return (
      item ?? {
        key: k.key,
        source: k.source,
        translation: "",
        status: "draft" as const,
        qa: [],
      }
    );
  });

  return (
    <>
      <div className="spread">
        <div>
          <h1>{project.name}</h1>
          <p className="sub mono" style={{ marginBottom: 0 }}>{project.path}</p>
        </div>
        <div className="row">
          {project.scan && <span className="badge neutral">{project.scan.framework}</span>}
          {project.scan?.localeFile && <span className="badge neutral">{project.scan.localeFile}</span>}
          {project.exportedBranch && <span className="badge ok">{project.exportedBranch}</span>}
        </div>
      </div>

      <div className="card">
        <Pipeline
          project={project}
          total={keys.length}
          translated={translated}
          approved={approved}
          flagged={flagged}
        />
        <div className="tiles">
          <div className="tile"><div className="n">{keys.length}</div><div className="l">keys</div></div>
          <div className="tile"><div className="n">{translated}</div><div className="l">translated</div></div>
          <div className="tile"><div className="n">{approved}</div><div className="l">approved</div></div>
          <div className="tile"><div className="n">{flagged}</div><div className="l">flagged</div></div>
          <div className="tile"><div className="n">{project.scan?.hardcoded.length ?? 0}</div><div className="l">hardcoded strings</div></div>
        </div>
        <div className="toolbar">
          <ActionsBar
            projectId={project.id}
            remaining={missing.length}
            hasTranslations={translated > 0}
          />
        </div>
      </div>

      <h2>Strings</h2>
      <StringsTable projectId={project.id} items={items} />

      <h2>Glossary</h2>
      <GlossaryEditor projectId={project.id} glossary={project.glossary} />

      <h2>Nexus runs <span className="muted small">— measured, not estimated</span></h2>
      <ReceiptsPanel runs={project.runs} />
    </>
  );
}
