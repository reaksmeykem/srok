"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ActionsBar({
  projectId,
  remaining,
  hasTranslations,
}: {
  projectId: string;
  remaining: number;
  hasTranslations: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  async function run(action: string, label: string) {
    setBusy(action);
    setStatus(`${label}…`);
    try {
      const res = await fetch(`/api/projects/${projectId}/${action}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `${label} failed`);
      setStatus(data.message ?? `${label} done`);
      router.refresh();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ textAlign: "right" }}>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="with-icon" disabled={busy !== null} onClick={() => run("scan", "Scanning")}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-2.6-6.4" />
            <path d="M21 4v5h-5" />
          </svg>
          Rescan
        </button>
        <button
          className="primary with-icon"
          disabled={busy !== null || remaining === 0}
          onClick={() => run("translate", `Translating ${remaining} strings`)}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5h8" />
            <path d="M8 5c0 4.5-2.2 7.6-5 9" />
            <path d="M5.5 9.5c1.2 2.4 3.2 4.2 5.5 5" />
            <path d="M13 20l4-9 4 9" />
            <path d="M14.6 17h4.8" />
          </svg>
          {busy === "translate" ? "Translating…" : remaining > 0 ? `Translate ${remaining}` : "Translated"}
        </button>
        <button className="with-icon" disabled={busy !== null || !hasTranslations} onClick={() => run("apply", "Writing km.json")}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
            <path d="M9 14l2 2 4-4" />
          </svg>
          Apply
        </button>
        <button className="with-icon" disabled={busy !== null || !hasTranslations} onClick={() => run("export", "Exporting branch")}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="6" r="2.2" />
            <circle cx="6" cy="18" r="2.2" />
            <circle cx="18" cy="12" r="2.2" />
            <path d="M6 8.2v7.6" />
            <path d="M8.2 6h3.3a4 4 0 0 1 4 4v.3" />
          </svg>
          Export branch
        </button>
      </div>
      {status && <p className="small muted" style={{ marginBottom: 0 }}>{status}</p>}
    </div>
  );
}
