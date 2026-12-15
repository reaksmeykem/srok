import type { Project } from "@srok/core";

type State = "done" | "current" | "todo";

export default function Pipeline({
  project,
  total,
  translated,
  approved,
  flagged,
}: {
  project: Project;
  total: number;
  translated: number;
  approved: number;
  flagged: number;
}) {
  const stages: { label: string; note: string; state: State }[] = [
    { label: "Scan", note: `${total} keys`, state: total > 0 ? "done" : "current" },
    {
      label: "Translate",
      note: `${translated}/${total}`,
      state: translated === 0 ? "todo" : translated < total ? "current" : "done",
    },
    {
      label: "QA",
      note: translated === 0 ? "waiting" : flagged > 0 ? `${flagged} flagged` : "clean",
      state: translated === 0 ? "todo" : "done",
    },
    {
      label: "Review",
      note: `${approved} approved`,
      state: approved === 0 ? "todo" : approved < total ? "current" : "done",
    },
    {
      label: "Apply",
      note: project.appliedAt ? "km written" : "not yet",
      state: project.appliedAt ? "done" : "todo",
    },
    {
      label: "Export",
      note: project.exportedBranch ?? "not yet",
      state: project.exportedAt ? "done" : "todo",
    },
  ];

  if (!stages.some((s) => s.state === "current")) {
    const next = stages.find((s) => s.state === "todo");
    if (next) next.state = "current";
  }

  return (
    <div className="pipeline">
      {stages.map((s) => (
        <div className={`pipe-step ${s.state}`} key={s.label}>
          <div className="pipe-bar" />
          <div className="pipe-label">
            {s.label}
            <span className="pipe-note">{s.note}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
