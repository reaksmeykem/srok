import { getProject, runQa, saveProject, saveRunReceipt, translateProject } from "@srok/core";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const project = getProject(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });
    const body = await req.json().catch(() => ({}));
    const { project: translated, receipt } = await translateProject(project, {
      limit: typeof body.limit === "number" ? body.limit : undefined,
    });
    const updated = runQa(translated);
    saveProject(updated);
    saveRunReceipt(updated, receipt);
    const ok = receipt.batches.filter((b) => b.ok).length;
    const failed = receipt.batches.length - ok;
    return Response.json({
      receipt,
      message: `Translated ${receipt.totals.strings} strings in ${receipt.batches.length} batches (${ok} ok${failed ? `, ${failed} failed` : ""}) · ${receipt.totals.promptTokens + receipt.totals.completionTokens} tokens · ${receipt.totals.latencyMs}ms.`,
    });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
