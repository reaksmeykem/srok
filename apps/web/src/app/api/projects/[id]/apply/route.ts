import { applyTranslations, getProject, runQa, saveProject } from "@srok/core";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const project = getProject(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });
    const updated = runQa(project);
    const result = applyTranslations(updated, updated.glossary.targetLocale || "km");
    updated.appliedAt = new Date().toISOString();
    saveProject(updated);
    return Response.json({ message: `Wrote ${result.file} (${result.written} keys).`, file: result.file });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
