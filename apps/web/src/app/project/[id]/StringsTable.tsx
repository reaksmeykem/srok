"use client";

import type { TranslationItem } from "@srok/core";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import InlineEdit from "../../InlineEdit";
import { IconAlert, IconCheck, IconList, IconPlus } from "../../icons";

type Filter = "all" | "flagged" | "missing";

export default function StringsTable({ projectId, items }: { projectId: string; items: TranslationItem[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(items);
  const [filter, setFilter] = useState<Filter>("all");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => setRows(items), [items]);

  const visible = useMemo(() => {
    if (filter === "flagged") return rows.filter((r) => r.qa.some((f) => f.severity !== "info"));
    if (filter === "missing") return rows.filter((r) => !r.translation);
    return rows;
  }, [rows, filter]);

  const model = useMemo(() => {
    const used = [...new Set(rows.map((r) => r.model).filter((m): m is string => !!m))];
    return used.length === 1 ? used[0].split("/").pop() : null;
  }, [rows]);

  async function save(key: string, patch: { translation?: string; approve?: boolean }) {
    setBusyKey(key);
    setError("");
    try {
      const res = await fetch(`/api/projects/${projectId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setRows((prev) => prev.map((r) => (r.key === key ? (data.item as TranslationItem) : r)));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <>
      <div className="h2row">
        <div>
          <h2>Strings</h2>
          {model && <div className="muted small" style={{ marginTop: 3 }}>translated with {model}</div>}
        </div>
        <div className="segmented">
          {(["all", "flagged", "missing"] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
              {f === "all" ? <IconList /> : f === "flagged" ? <IconAlert /> : <IconPlus />}
              {f}{" "}
              <span className="muted">
                {f === "all"
                  ? rows.length
                  : f === "flagged"
                    ? rows.filter((r) => r.qa.some((x) => x.severity !== "info")).length
                    : rows.filter((r) => !r.translation).length}
              </span>
            </button>
          ))}
        </div>
      </div>
      {error && (
        <div className="small" style={{ color: "var(--error)", margin: "-6px 0 10px" }}>{error}</div>
      )}
      <div className="card" style={{ padding: 0 }}>
      <table className="strings">
        <thead>
          <tr>
            <th style={{ width: "25%" }}>Key</th>
            <th style={{ width: "27%" }}>English</th>
            <th style={{ width: "34%" }}>Khmer</th>
            <th className="time-col">Time</th>
            <th className="status-col">Status</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.key}>
              <td>
                <span className="key-chip mono">{row.key}</span>
              </td>
              <td className="source-cell">{row.source}</td>
              <td>
                <InlineEdit
                  khmer
                  multiline
                  value={row.translation}
                  placeholder="Click to add Khmer…"
                  label={`Khmer for ${row.key}`}
                  onSave={(value) => save(row.key, { translation: value })}
                />
                {row.qa.length > 0 && (
                  <ul className="flags">
                    {row.qa.map((f, i) => (
                      <li key={i} style={f.severity === "error" ? { color: "var(--error)" } : undefined}>
                        {f.message}
                      </li>
                    ))}
                  </ul>
                )}
              </td>
              <td className="time-col">
                {row.translation && row.latencyMs ? `${Math.round(row.latencyMs / 100) / 10}s` : "—"}
              </td>
              <td className="status-col">
                {row.status === "approved" ? (
                  <span className="state ok" title="Approved" aria-label="Approved">
                    <IconCheck />
                  </span>
                ) : row.translation ? (
                  <button
                    className="state-btn"
                    disabled={busyKey === row.key}
                    title="Approve"
                    aria-label={`Approve ${row.key}`}
                    onClick={() => save(row.key, { approve: true })}
                  >
                    <IconCheck />
                  </button>
                ) : (
                  <span className="state none" title="Missing translation" aria-label="Missing translation">—</span>
                )}
              </td>
            </tr>
          ))}
          {visible.length === 0 && (
            <tr><td colSpan={5} className="muted" style={{ textAlign: "center", padding: 28 }}>Nothing here.</td></tr>
          )}
        </tbody>
      </table>
      </div>
    </>
  );
}
