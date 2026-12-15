"use client";

import { useEffect, useRef, useState } from "react";

export default function InlineEdit({
  value,
  onSave,
  placeholder,
  khmer,
  multiline,
  label,
}: {
  value: string;
  onSave: (next: string) => void;
  placeholder?: string;
  khmer?: boolean;
  multiline?: boolean;
  label?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancelled = useRef(false);

  useEffect(() => setDraft(value), [value]);

  function commit() {
    setEditing(false);
    if (cancelled.current) {
      cancelled.current = false;
      setDraft(value);
      return;
    }
    if (draft !== value) onSave(draft);
  }

  function cancel() {
    cancelled.current = true;
    setEditing(false);
  }

  if (!editing) {
    return (
      <button
        type="button"
        className={`cell-display${khmer ? " khmer" : ""}`}
        aria-label={label}
        title="Click to edit"
        onClick={() => setEditing(true)}
      >
        {value || <span className="cell-placeholder">{placeholder ?? "Click to edit"}</span>}
      </button>
    );
  }

  const className = `cell-input${khmer ? " khmer" : ""}`;

  if (multiline) {
    return (
      <textarea
        className={className}
        autoFocus
        rows={1}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          e.currentTarget.style.height = "auto";
          e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
        }}
        onFocus={(e) => {
          e.currentTarget.style.height = "auto";
          e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`;
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Escape") cancel();
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            commit();
          }
        }}
      />
    );
  }

  return (
    <input
      type="text"
      className={className}
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
    />
  );
}
