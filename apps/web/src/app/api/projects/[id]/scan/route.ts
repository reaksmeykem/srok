import { getProject, runQa, saveProject, scanProject } from "@srok/core";

export const dynamic = "force-dynamic";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const project = getProject(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });
    project.scan = scanProject(project.path);
    const updated = runQa(project);
    saveProject(updated);
    return Response.json({
      message: `Scanned: ${updated.scan?.keys.length ?? 0} keys, ${updated.scan?.hardcoded.length ?? 0} hardcoded strings.`,
    });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
