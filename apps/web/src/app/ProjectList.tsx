import Link from "next/link";

interface Row {
  id: string;
  name: string;
  path: string;
  keys: number;
  translated: number;
}

export default function ProjectList({ projects }: { projects: Row[] }) {
  if (projects.length === 0) {
    return <div className="empty">No projects yet. Add a repo or try the demo shop.</div>;
  }
  return (
    <div className="card" style={{ padding: 0 }}>
      <table>
        <thead>
          <tr>
            <th>Project</th>
            <th>Path</th>
            <th>Keys</th>
            <th>Translated</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {projects.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td className="mono muted">{p.path}</td>
              <td>{p.keys}</td>
              <td>{p.translated}</td>
              <td>
                <Link className="btn" href={`/project/${p.id}`}>Open</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
