"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconBranch, IconFileCheck, IconRefresh, IconTranslate } from "../../icons";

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
  const [prUrl, setPrUrl] = useState("");

  async function run(action: string, label: string) {
    setBusy(action);
    setStatus(`${label}…`);
    try {
      const res = await fetch(`/api/projects/${projectId}/${action}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `${label} failed`);
      setStatus(data.message ?? `${label} done`);
      if (data.prUrl) setPrUrl(data.prUrl);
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
        <button disabled={busy !== null} onClick={() => run("scan", "Scanning")}>
          <IconRefresh />
          Rescan
        </button>
        <button
          className="primary"
          disabled={busy !== null || remaining === 0}
          onClick={() => run("translate", `Translating ${remaining} strings`)}
        >
          <IconTranslate />
          {busy === "translate" ? "Translating…" : remaining > 0 ? `Translate ${remaining}` : "Translated"}
        </button>
        <button disabled={busy !== null || !hasTranslations} onClick={() => run("apply", "Writing km.json")}>
          <IconFileCheck />
          Apply
        </button>
        <button disabled={busy !== null || !hasTranslations} onClick={() => run("export", "Exporting branch")}>
          <IconBranch />
          Export branch
        </button>
      </div>
      {status && <p className="small muted" style={{ marginBottom: 0 }}>{status}</p>}
      {prUrl && (
        <p className="small" style={{ marginBottom: 0 }}>
          <a href={prUrl} target="_blank" rel="noreferrer">{prUrl}</a>
        </p>
      )}
    </div>
  );
}
