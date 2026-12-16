import { getProject, missingKeys } from "@srok/core";
import { notFound } from "next/navigation";
import { IconAlert, IconBranch, IconCheck, IconCode, IconList, IconTranslate } from "../../icons";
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
        <h1 style={{ margin: 0 }}>{project.name}</h1>
        <ActionsBar projectId={project.id} remaining={missing.length} hasTranslations={translated > 0} />
      </div>
      <div className="proj-meta">
        <span className="proj-meta-path mono" title={project.path}>{project.path}</span>
        {project.scan && (
          <>
            <span className="proj-meta-sep" />
            <span className="proj-meta-tag">{project.scan.framework}</span>
          </>
        )}
        {project.scan?.localeFile && (
          <>
            <span className="proj-meta-sep" />
            <span className="proj-meta-tag mono">{project.scan.localeFile}</span>
          </>
        )}
        {project.scan?.khmerSetup && !project.scan.khmerSetup.webfont && (
          <>
            <span className="proj-meta-sep" />
            <span className="proj-meta-tag proj-meta-warn">no Khmer webfont</span>
          </>
        )}
        {project.scan?.khmerSetup?.tightLineHeight && (
          <>
            <span className="proj-meta-sep" />
            <span className="proj-meta-tag proj-meta-warn">tight line-height</span>
          </>
        )}
        {project.exportedBranch && (
          <>
            <span className="proj-meta-sep" />
            <span className="proj-meta-tag proj-meta-branch"><IconBranch />{project.exportedBranch}</span>
          </>
        )}
      </div>

      <Pipeline
        project={project}
        total={keys.length}
        translated={translated}
        approved={approved}
      />

      <div className="summary">
        <div className="tiles">
          <div className="tile">
            <IconList className="tile-icon" />
            <div className="l">keys</div>
            <div className="n">{keys.length}</div>
          </div>
          <div className="tile accent">
            <IconTranslate className="tile-icon" />
            <div className="l">translated</div>
            <div className="n">{translated}</div>
          </div>
          <div className="tile ok">
            <IconCheck className="tile-icon" />
            <div className="l">approved</div>
            <div className="n">{approved}</div>
          </div>
          <div className="tile warn">
            <IconAlert className="tile-icon" />
            <div className="l">flagged</div>
            <div className="n">{flagged}</div>
          </div>
          <div className="tile">
            <IconCode className="tile-icon" />
            <div className="l">hardcoded strings</div>
            <div className="n">{project.scan?.hardcoded.length ?? 0}</div>
          </div>
        </div>
      </div>

      <StringsTable projectId={project.id} items={items} />

      <h2>Glossary</h2>
      <GlossaryEditor projectId={project.id} glossary={project.glossary} />

      <h2>Nexus runs <span className="muted small">— measured, not estimated</span></h2>
      <ReceiptsPanel runs={project.runs} />
    </>
  );
}
