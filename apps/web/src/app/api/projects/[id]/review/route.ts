import { checkItem, getProject, saveProject } from "@srok/core";
import type { TranslationItem } from "@srok/core";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    const project = getProject(id);
    if (!project) return Response.json({ error: "Project not found" }, { status: 404 });
    const body = await req.json();
    const key = String(body.key ?? "");
    const scanKey = project.scan?.keys.find((k) => k.key === key);
    if (!scanKey) return Response.json({ error: `Unknown key: ${key}` }, { status: 400 });

    const current: TranslationItem = project.translations[key] ?? {
      key,
      source: scanKey.source,
      translation: "",
      status: "draft",
      qa: [],
    };
    const updated: TranslationItem = { ...current };
    if (typeof body.translation === "string") {
      updated.translation = body.translation;
      updated.status = "draft";
      updated.edited = true;
    }
    if (body.approve === true) {
      if (!updated.translation) return Response.json({ error: "Cannot approve an empty translation" }, { status: 400 });
      updated.status = "approved";
    }
    updated.qa = updated.translation ? checkItem(updated, project.glossary) : [];
    project.translations[key] = updated;
    saveProject(project);
    return Response.json({ item: updated });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 400 });
  }
}
