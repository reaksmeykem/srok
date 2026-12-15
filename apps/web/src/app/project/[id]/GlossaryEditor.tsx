"use client";

import type { Glossary, GlossaryEntry } from "@srok/core";
import { useRouter } from "next/navigation";
import { useState } from "react";
import InlineEdit from "../../InlineEdit";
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
    <div className="card glossary">
      <div className="field">
        <label className="small muted" htmlFor="glossary-tone">Tone</label>
        <input
          id="glossary-tone"
          type="text"
          className="wide"
          value={tone}
          placeholder="Friendly and warm, formal on checkout"
          onChange={(e) => setTone(e.target.value)}
        />
      </div>

      <div className="glossary-head">
        <span>Term</span>
        <span>Khmer</span>
        <span>Keep as-is</span>
        <span />
      </div>

      {entries.map((entry, i) => (
        <div className="glossary-row" key={i}>
          <InlineEdit
            value={entry.term}
            placeholder="Add term…"
            label={`Term ${i + 1}`}
            onSave={(next) => update(i, { term: next })}
          />
          <InlineEdit
            khmer
            value={entry.translation}
            placeholder="Add Khmer…"
            label={`Khmer for ${entry.term || `term ${i + 1}`}`}
            onSave={(next) => update(i, { translation: next })}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={!!entry.doNotTranslate}
              onChange={(e) => update(i, { doNotTranslate: e.target.checked })}
            />
            <span className="small muted">do not translate</span>
          </label>
          <button
            className="row-remove"
            title="Remove term"
            aria-label={`Remove ${entry.term || "term"}`}
            onClick={() => setEntries((prev) => prev.filter((_, idx) => idx !== i))}
          >
            <IconTrash />
          </button>
        </div>
      ))}

      {entries.length === 0 && <p className="muted small glossary-empty">No terms yet — add one to keep brand names and phrasing consistent.</p>}

      <div className="glossary-foot">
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
