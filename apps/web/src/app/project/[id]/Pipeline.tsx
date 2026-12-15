import type { Project } from "@srok/core";
import { IconCheck } from "../../icons";

type State = "done" | "current" | "todo";

export default function Pipeline({
  project,
  total,
  translated,
  approved,
}: {
  project: Project;
  total: number;
  translated: number;
  approved: number;
}) {
  const stages: { label: string; state: State }[] = [
    { label: "Scan", state: total > 0 ? "done" : "current" },
    {
      label: "Translate",
      state: translated === 0 ? "todo" : translated < total ? "current" : "done",
    },
    { label: "QA", state: translated === 0 ? "todo" : "done" },
    { label: "Review", state: approved === 0 ? "todo" : approved < total ? "current" : "done" },
    { label: "Apply", state: project.appliedAt ? "done" : "todo" },
    { label: "Export", state: project.exportedAt ? "done" : "todo" },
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
        </li>
      ))}
    </ol>
  );
}
