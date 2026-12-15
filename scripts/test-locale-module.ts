import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanProject, applyTranslations } from "@srok/core";
import type { Project } from "@srok/core";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "srok-module-"));
fs.mkdirSync(path.join(dir, "src", "locales"), { recursive: true });
fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies: { next: "15.0.0" } }));

const source = `// Locale strings for the marketing site
export type Messages = typeof messages;

const messages = {
  nav: {
    home: "Home",
    "about us": "About us",
  },
  hero: {
    title: \`Welcome to Borey Coffee\`,
    subtitle: 'Order ahead, skip the line',
    cta: "Order now",
  },
  items: ["one", "two"],
  count: 12,
  footer: { note: "Made in Phnom Penh" },
} as const;

export default messages;
`;
fs.writeFileSync(path.join(dir, "src", "locales", "en.ts"), source);

const scan = scanProject(dir);
console.log("framework:", scan.framework);
console.log("localeFile:", scan.localeFile);
console.log("keys:", scan.keys.length, scan.keys.map((k) => k.key).join(", "));

const project = {
  id: "test",
  name: "test",
  path: dir,
  createdAt: new Date().toISOString(),
  scan,
  glossary: { targetLocale: "km", tone: "formal", entries: [] },
  translations: Object.fromEntries(
    scan.keys.map((k) => [
      k.key,
      { key: k.key, source: k.source, translation: `[km] ${k.source}`, status: "draft" as const, qa: [] },
    ]),
  ),
  runs: [],
} satisfies Project;

const result = applyTranslations(project);
console.log("applied:", result.file, "written:", result.written, "skipped:", result.skipped);

const out = fs.readFileSync(path.join(dir, result.file), "utf8");
const checks: [string, boolean][] = [
  ["output is a .ts module", result.file.endsWith("km.ts")],
  ["keeps type alias", out.includes("export type Messages = typeof messages;")],
  ["keeps 'as const'", out.includes("} as const;")],
  ["keeps comments", out.includes("// Locale strings")],
  ["translates nested key", out.includes('home: "[km] Home"')],
  ["translates quoted key", out.includes('"about us": "[km] About us"')],
  ["translates template value", out.includes('title: "[km] Welcome to Borey Coffee"')],
  ["keeps array untouched", out.includes('items: ["one", "two"]')],
  ["keeps number untouched", out.includes("count: 12")],
  ["keeps export default", out.includes("export default messages;")],
  ["no English left for translated keys", !out.includes('cta: "Order now"')],
];
let failed = 0;
for (const [label, ok] of checks) {
  console.log(ok ? "PASS" : "FAIL", label);
  if (!ok) failed++;
}
console.log("\n--- km.ts ---\n" + out);
fs.rmSync(dir, { recursive: true, force: true });
process.exit(failed === 0 ? 0 : 1);
