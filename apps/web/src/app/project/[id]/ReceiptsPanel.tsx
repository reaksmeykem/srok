import type { RunReceipt } from "@srok/core";

export default function ReceiptsPanel({ runs }: { runs: RunReceipt[] }) {
  if (runs.length === 0) {
    return <div className="empty">No Nexus runs yet. Translate something and the receipt lands here and in <span className="mono">evidence/runs/</span>.</div>;
  }
  return (
    <div className="card" style={{ padding: 0 }}>
      <table>
        <thead>
          <tr>
            <th>Run</th>
            <th>Model requested</th>
            <th>Models served</th>
            <th>Strings</th>
            <th>Tokens (in/out)</th>
            <th>Latency</th>
          </tr>
        </thead>
        <tbody>
          {[...runs].reverse().map((run) => (
            <tr key={run.id}>
              <td className="mono">{new Date(run.startedAt).toLocaleString()}</td>
              <td className="mono">{run.modelRequested}</td>
              <td className="mono">{[...new Set(run.batches.map((b) => b.model))].join(", ")}</td>
              <td>{run.totals.strings}</td>
              <td className="mono">{run.totals.promptTokens} / {run.totals.completionTokens}</td>
              <td>{run.totals.latencyMs}ms</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
