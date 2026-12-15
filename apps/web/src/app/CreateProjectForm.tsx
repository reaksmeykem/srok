"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconPlus, IconSparkle } from "./icons";

export default function CreateProjectForm({ demoPath }: { demoPath: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(demo: boolean) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(demo ? { demo: true } : { name, path }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create project");
      router.push(`/project/${data.project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="row">
        <input
          type="text"
          placeholder="Project name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ minWidth: 180 }}
        />
        <input
          type="text"
          className="mono"
          placeholder={`Local path to a repo, e.g. ${demoPath}`}
          value={path}
          onChange={(e) => setPath(e.target.value)}
          style={{ flex: 1, minWidth: 320 }}
        />
        <button className="primary" disabled={busy || !path.trim()} onClick={() => create(false)}>
          <IconPlus />
          {busy ? "Scanning…" : "Add project"}
        </button>
        <button disabled={busy} onClick={() => create(true)}>
          <IconSparkle />
          Try the demo shop
        </button>
      </div>
      {error && <p className="small" style={{ color: "var(--error)", marginBottom: 0 }}>{error}</p>}
      <p className="small muted" style={{ marginBottom: 0 }}>
        Works with <span className="mono">en.json</span> or <span className="mono">en.ts</span> locale files. The demo
        copies <span className="mono">fixtures/demo-shop</span> into a fresh git repo and scans it — nothing in this
        repo is modified.
      </p>
    </div>
  );
}
