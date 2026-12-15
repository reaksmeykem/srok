import { applyTranslations, exportBranch, getProject, runQa, saveProject } from "@srok/core";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const project = getProject(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });
    const locale = project.glossary.targetLocale || "km";
    const updated = runQa(project);
    const applied = applyTranslations(updated, locale);
    const result = exportBranch(updated, [applied.file], locale);
    updated.appliedAt = new Date().toISOString();
    updated.exportedAt = new Date().toISOString();
    updated.exportedBranch = result.branch;
    saveProject(updated);
    return Response.json({
      message: `Branch ${result.branch} · ${result.commit}. Next: ${result.prHint}`,
      branch: result.branch,
      prHint: result.prHint,
    });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
