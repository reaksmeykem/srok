import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { dataDir, ensureDir } from "./paths";
import type { Project } from "./types";

interface StoreFile {
  projects: Project[];
}

function storePath(): string {
  return path.join(dataDir(), "projects.json");
}

function read(): StoreFile {
  try {
    const raw = fs.readFileSync(storePath(), "utf8");
    return JSON.parse(raw) as StoreFile;
  } catch {
    return { projects: [] };
  }
}

function write(data: StoreFile): void {
  ensureDir(dataDir());
  fs.writeFileSync(storePath(), JSON.stringify(data, null, 2), "utf8");
}

export function listProjects(): Project[] {
  return read().projects.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getProject(id: string): Project | undefined {
  return read().projects.find((p) => p.id === id);
}

export function createProject(name: string, projectPath: string): Project {
  const project: Project = {
    id: crypto.randomUUID().slice(0, 8),
    name,
    path: path.resolve(projectPath),
    createdAt: new Date().toISOString(),
    glossary: { targetLocale: "km", tone: "formal", entries: [] },
    translations: {},
    runs: [],
  };
  const data = read();
  data.projects.push(project);
  write(data);
  return project;
}

export function saveProject(project: Project): Project {
  const data = read();
  const idx = data.projects.findIndex((p) => p.id === project.id);
  if (idx === -1) throw new Error(`Project ${project.id} not found`);
  data.projects[idx] = project;
  write(data);
  return project;
}

export function deleteProject(id: string): void {
  const data = read();
  data.projects = data.projects.filter((p) => p.id !== id);
  write(data);
}
