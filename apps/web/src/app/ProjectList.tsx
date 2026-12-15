"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconArrowRight, IconTrash } from "./icons";

interface Row {
  id: string;
  name: string;
  path: string;
  framework: string;
  keys: number;
  translated: number;
}

export default function ProjectList({ projects }: { projects: Row[] }) {
  const router = useRouter();
  const [removing, setRemoving] = useState<string | null>(null);

  async function remove(id: string) {
    setRemoving(id);
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    setRemoving(null);
    router.refresh();
  }

  if (projects.length === 0) {
    return <div className="empty">No projects yet. Add a repo or try the demo shop.</div>;
  }

  return (
    <div className="project-grid">
      {projects.map((p) => {
        const pct = p.keys > 0 ? Math.round((p.translated / p.keys) * 100) : 0;
        return (
          <article className="project-card" key={p.id}>
            <div className="spread">
              <Link className="project-name" href={`/project/${p.id}`}>
                {p.name}
              </Link>
              <span className="badge neutral">{p.framework}</span>
            </div>
            <p className="project-path mono muted">{p.path}</p>
            <div className="progress" aria-hidden>
              <div style={{ width: `${pct}%` }} />
            </div>
            <div className="spread project-footer">
              <span className="small muted">
                {p.keys === 0 ? "no locale file found" : `${p.translated} of ${p.keys} translated`}
              </span>
              <div className="row">
                <button
                  disabled={removing === p.id}
                  onClick={() => remove(p.id)}
                  title="Remove from Srok — files on disk are untouched"
                >
                  <IconTrash />
                  Remove
                </button>
                <Link className="btn" href={`/project/${p.id}`}>
                  <IconArrowRight />
                  Open
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
