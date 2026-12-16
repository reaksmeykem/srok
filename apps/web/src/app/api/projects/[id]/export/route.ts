import { applyTranslations, exportBranch, getProject, openPullRequest, runQa, saveProject } from "@srok/core";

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

    let prUrl: string | undefined;
    let prError: string | undefined;
    if (result.hasRemote) {
      try {
        prUrl = openPullRequest(updated, result).url;
        updated.exportedPrUrl = prUrl;
      } catch (err) {
        prError = err instanceof Error ? err.message.split("\n")[0] : String(err);
      }
    }
    saveProject(updated);

    const message = prUrl
      ? `Branch ${result.branch} · ${result.commit}. Pull request: ${prUrl}`
      : `Branch ${result.branch} · ${result.commit}. ${prError ? `PR not opened (${prError}). ` : ""}Next: ${result.prHint}`;
    return Response.json({ message, branch: result.branch, prUrl, prHint: result.prHint });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
