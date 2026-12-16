# ស្រុក Srok — Khmer-first app localizer

**Repo in. Reviewed Khmer PR out.**

Srok takes a web app that has never been localized, and walks it through the full Khmer localization workflow: scan → glossary → translate → QA → human review → apply → export. Every model call goes through **Fireworks Nexus** (`model: auto` by default), and every run leaves a measured receipt — model served, latency, tokens — saved to `evidence/runs/`.

Built for the [Fireworks Ultra-fast Buildathon](https://ultra-fast-buildathon.fireworks.ai/) (Dec 14–21, 2026).

## Why

Cambodia's apps are overwhelmingly English-first. Generic translation tools treat Khmer as one language among 150: no glossary consistency, no awareness that Khmer text runs ~1.3–1.8× longer than English and overflows fixed-width buttons, no Khmer font/script checks. Srok is Khmer-first: the workflow, the QA rules, and the defaults are designed around the script.

## Quickstart

```bash
npm install
export FIREWORKS_API_KEY=...        # from https://fireworks.ai → Nexus dashboard
npm run dev                         # http://localhost:3210
```

Click **Try the demo shop** — Srok copies `fixtures/demo-shop` (Borey Coffee, a Next.js app with 40 keys + hardcoded strings) into a fresh git repo, then:

1. **Scan** — finds `locales/en.json` (or an `en.ts` / `en.js` locale module), flattens 40 keys, flags hardcoded UI strings in JSX, and checks CSS for Khmer webfonts and too-tight `line-height` (warns in the project header).
2. **Glossary** — brand terms stay in English; `order → ការកម្ម៉ង់`, `checkout → គិតលុយ`, tone = formal.
3. **Translate** — batches of 20 strings through Nexus `auto`; every batch records the model that actually served it.
4. **QA** — flags: not translated, no Khmer script, text expansion (overflow risk, measured by visible width so combining marks don't count), glossary violations, spaces between Khmer words (use ZWSP U+200B), long Khmer strings without ZWSP break points, and mixed Khmer/Arabic digits.
5. **Review** — fix or approve each string in the table; edits are instant.
6. **Apply** — writes `locales/km.json` (or `km.ts` next to an `en.ts`, keeping its types and comments) to the target repo.
7. **Export** — branch `srok/km` + commit, then pushes and opens a PR with `gh` (with the run receipt in the body); falls back to a `git push` hint when the repo has no remote or `gh` isn't authenticated.

## CLI

```bash
npm run srok -- scan <path-to-repo>
npm run srok -- translate <path-to-repo> [--limit 20] [--model auto]
npm run srok -- apply <path-to-repo>
npm run srok -- export <path-to-repo>
```

## Configuration

| Env var | Default | Purpose |
|---|---|---|
| `FIREWORKS_API_KEY` (or `SROK_FIREWORKS_KEY`) | — | Fireworks key, required to translate |
| `SROK_MODEL` | `auto` | Model requested from Nexus (`auto`, or a specific open-weight model for the open-only stream) |
| `SROK_BASE_URL` | `https://api.fireworks.ai/inference/v1` | OpenAI-compatible endpoint |

## Evidence

Every translate run appends a JSON receipt to `evidence/runs/` and shows it in the UI under **Nexus runs** — requested model, models actually served per batch, strings, prompt/completion tokens, measured latency. These are measured values from the API responses, not estimates.

## Architecture

```
packages/core     scanner · glossary · translate (Nexus client) · QA · apply · export · evidence
apps/web          Next.js 15 review UI (strings table, glossary editor, run receipts)
fixtures/demo-shop  Borey Coffee — demo target app (Next.js, en.json + hardcoded strings)
evidence/runs     measured run receipts
```

- State is a local JSON store (`~/.srok/projects.json`) — no server, no accounts.
- Translations are cached per key hash: re-runs only translate what changed.
- A repo can carry its own `srok.glossary.json` (the demo does) so brand terms are enforced from the first run.

## Scope notes

- Supports apps whose English strings live in `locales/`, `messages/`, `i18n/`, `lang/`, or `translations/` as either `en.json` or an `en.ts` / `en.js` / `en.mjs` module exporting a nested object. That covers next-intl, i18next, vue-i18n and svelte-i18n. Modules are parsed statically — comments, type aliases and `as const` are preserved when writing `km.ts`, and non-string values (arrays, numbers) are left untouched.
- Not supported: gettext `.po`, YAML, Flutter `.arb`, iOS `.strings`, Android `strings.xml`, and non-JS ecosystems. JSX hardcoded strings are reported for migration rather than auto-codemodded in this version.
- Built during the buildathon window (started Dec 15, 2026).

## Credits & disclosure

- Khmer terminology rules were informed by the open [khmer-localization](https://github.com/Chhunsour/khmer-localization) toolkit by Seng Chhunsour (MIT) — used as reference only; all code here was written for this project.
- Substantial parts of this codebase were written with AI assistance (Claude Code + Fireworks Nexus); all of it during the buildathon window.
