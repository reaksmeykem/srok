import type { Project } from "@srok/core";
import { IconCheck } from "../../icons";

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
    <ol className="pipeline">
      {stages.map((s, i) => (
        <li className={`pipe-step ${s.state}`} key={s.label}>
          <span className="pipe-marker" aria-hidden="true">
            {s.state === "done" ? <IconCheck /> : i + 1}
          </span>
          <span className="pipe-label">{s.label}</span>
          <span className="pipe-note">{s.note}</span>
        </li>
      ))}
    </ol>
  );
}
