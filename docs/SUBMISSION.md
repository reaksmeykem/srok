# Buildathon submission checklist

Deadline: **Monday, December 21, 2026, 07:59 UTC** (14:59 ICT). Submit on HackerSquad.

## Hard requirements → where we satisfy them

| Requirement | Status / where |
|---|---|
| New project started during the build window (from Dec 14) | First commit **Dec 15, 2026** — keep `git log` proof |
| Public GitHub repository | Create `srok` on GitHub as **public** and push (do this before the deadline; the repo history shows the build window) |
| Working example solving a concrete problem | Demo shop (Borey Coffee) → Khmer `locales/km.json` + `srok/km` branch |
| Meaningful, verifiable Nexus use | Every translation is a real `POST /chat/completions` to Fireworks; receipts in `evidence/runs/` record serving model, tokens, latency |
| Private Nexus dashboard screenshot per builder | Take from https://fireworks.ai dashboard → attach in submission (do **not** commit private screenshots if they show account details) |
| Demo video on HackerSquad | Script below; must be a real run, not a mock |
| Disclose prior work / third-party / AI assistance | `README.md` → Credits & disclosure |
| Team ≤ 5, each 18+, individually registered & approved | Confirm before submitting |
| Track + model option chosen once | Recommended: **Indie**, open-weight-only stream (`SROK_MODEL=glm-5p3` or `kimi-k3`; still runs `auto` for the mixed stream) |
| Token spend earns no points | Don't pitch volume; pitch the workflow and the measured evidence |

## Video script (4 required parts, ~3 minutes total)

1. **The problem (30s).** "Cambodian shops ship English-only apps. Translating 40 strings by hand takes hours; generic tools ignore Khmer script, text expansion, and brand terms." Show the English Borey Coffee shop.
2. **Walkthrough + Nexus (45s).** "Srok scans the repo, builds a glossary, and translates through Fireworks Nexus with `model: auto`. I used Nexus inside my coding agent to build the pipeline; at runtime every batch reports which model served it." Show `evidence/runs/` + the Nexus runs table.
3. **Working demo (60s).** Real input: click **Try the demo shop** → **Translate** → review one string → **Apply** → show `locales/km.json` and the `srok/km` commit. If the demo app is installed, show the Khmer page.
4. **Favorite feature (20s).** "My favorite feature about Fireworks Nexus is **Auto** — I don't have to pick a model per batch; it routes each request and tells me what served it, so my evidence is measured, not guessed. For example, this run served by `<model from receipt>` at `<latency>`ms."

## Pre-submission run (do this once, keep the receipts)

```bash
npm install
powershell -File scripts\with-nexus-key.ps1 "npm run srok -- translate <demo-copy-path>"
npm run dev   # full UI run for the video
```

Then:
- [ ] `evidence/runs/` has at least one receipt from a real run
- [ ] Screenshot of Nexus dashboard (private) saved for submission
- [ ] Repo public + pushed with the build-window history
- [ ] Video uploaded to HackerSquad with all four parts
- [ ] Track selected (Indie recommended), contributors listed
- [ ] `README.md` disclosure section reviewed
