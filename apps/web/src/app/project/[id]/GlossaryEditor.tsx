"use client";

import type { Glossary, GlossaryEntry } from "@srok/core";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconCheck, IconPlus, IconTrash } from "../../icons";

export default function GlossaryEditor({ projectId, glossary }: { projectId: string; glossary: Glossary }) {
  const router = useRouter();
  const [entries, setEntries] = useState<GlossaryEntry[]>(glossary.entries);
  const [tone, setTone] = useState(glossary.tone);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  function update(index: number, patch: Partial<GlossaryEntry>) {
    setEntries((prev) => prev.map((e, i) => (i === index ? { ...e, ...patch } : e)));
  }

  async function save() {
    setBusy(true);
    setStatus("");
    try {
      const res = await fetch(`/api/projects/${projectId}/glossary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ glossary: { ...glossary, tone, entries } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setStatus("Saved — QA re-run with the new terms.");
      router.refresh();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 12 }}>
        <span className="small muted">Tone</span>
        <input type="text" className="wide" style={{ flex: 1 }} value={tone} onChange={(e) => setTone(e.target.value)} />
      </div>
      {entries.map((entry, i) => (
        <div className="glossary-row" key={i}>
          <input type="text" value={entry.term} placeholder="term" onChange={(e) => update(i, { term: e.target.value })} />
          <input
            type="text"
            className="khmer"
            value={entry.translation}
            placeholder="ខ្មមែរ"
            onChange={(e) => update(i, { translation: e.target.value })}
          />
          <label className="small muted" style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input
              type="checkbox"
              checked={!!entry.doNotTranslate}
              onChange={(e) => update(i, { doNotTranslate: e.target.checked })}
            />
            keep as-is
          </label>
          <button onClick={() => setEntries((prev) => prev.filter((_, idx) => idx !== i))}>
            <IconTrash />
            Remove
          </button>
        </div>
      ))}
      <div className="row" style={{ marginTop: 10 }}>
        <button onClick={() => setEntries((prev) => [...prev, { term: "", translation: "" }])}>
          <IconPlus />
          Add term
        </button>
        <button className="primary" disabled={busy} onClick={save}>
          <IconCheck />
          {busy ? "Saving…" : "Save glossary"}
        </button>
        {status && <span className="small muted">{status}</span>}
      </div>
    </div>
  );
}
