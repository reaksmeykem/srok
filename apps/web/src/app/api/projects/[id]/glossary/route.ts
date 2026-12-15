import { getProject, runQa, saveProject } from "@srok/core";
import type { Glossary } from "@srok/core";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const project = getProject(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });
    const body = await req.json();
    const glossary = body.glossary as Glossary;
    if (!glossary || !Array.isArray(glossary.entries)) {
      return Response.json({ error: "glossary.entries must be an array" }, { status: 400 });
    }
    project.glossary = {
      targetLocale: glossary.targetLocale || "km",
      tone: String(glossary.tone ?? ""),
      entries: glossary.entries
        .filter((e) => e && typeof e.term === "string" && e.term.trim())
        .map((e) => ({
          term: e.term.trim(),
          translation: String(e.translation ?? ""),
          doNotTranslate: !!e.doNotTranslate,
          note: e.note,
        })),
    };
    const updated = runQa(project);
    saveProject(updated);
    return Response.json({ message: `Glossary saved (${updated.glossary.entries.length} terms).` });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
