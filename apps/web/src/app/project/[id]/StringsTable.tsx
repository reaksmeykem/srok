"use client";

import type { TranslationItem } from "@srok/core";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { IconCheck } from "../../icons";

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
    <div className="card" style={{ padding: 0 }}>
      <div className="row" style={{ padding: "12px 14px", borderBottom: "1px solid var(--border)" }}>
        <div className="segmented">
          {(["all", "flagged", "missing"] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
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
        {error && <span className="small" style={{ color: "var(--error)" }}>{error}</span>}
      </div>
      <table>
        <thead>
          <tr>
            <th style={{ width: "22%" }}>Key</th>
            <th style={{ width: "26%" }}>English</th>
            <th style={{ width: "36%" }}>Khmer</th>
            <th style={{ width: "16%" }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.key}>
              <td className="mono">
                {row.key}
                {row.model && (
                  <div className="muted small" title={row.model}>
                    {row.model.split("/").pop()} · {Math.round((row.latencyMs ?? 0) / 100) / 10}s
                  </div>
                )}
              </td>
              <td>{row.source}</td>
              <td>
                <textarea
                  className="khmer"
                  defaultValue={row.translation}
                  disabled={busyKey === row.key}
                  onBlur={(e) => {
                    const value = e.target.value;
                    if (value !== row.translation) void save(row.key, { translation: value });
                  }}
                />
                {row.qa.length > 0 && (
                  <ul className="flags">
                    {row.qa.map((f, i) => (
                      <li key={i} className={f.severity === "error" ? "" : ""} style={f.severity === "error" ? { color: "var(--error)" } : undefined}>
                        {f.message}
                      </li>
                    ))}
                  </ul>
                )}
              </td>
              <td>
                {row.status === "approved" ? (
                  <span className="badge ok">approved</span>
                ) : row.translation ? (
                  <button disabled={busyKey === row.key} onClick={() => save(row.key, { approve: true })}>
                    <IconCheck />
                    Approve
                  </button>
                ) : (
                  <span className="badge neutral">missing</span>
                )}
              </td>
            </tr>
          ))}
          {visible.length === 0 && (
            <tr><td colSpan={4} className="muted" style={{ textAlign: "center", padding: 24 }}>Nothing here.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
