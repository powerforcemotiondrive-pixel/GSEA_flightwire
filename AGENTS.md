# ENAC GSEA FlightWire — AI Agent Guidelines & Architecture Rules

This repository houses the **ENAC GSEA FlightWire Aviation Intelligence Hub** for ENAC (École Nationale de l'Aviation Civile) — an aviation news, incident briefing, and aircraft fleet intelligence portal designed for GSEA Technical English (`AT`) students and Moodle integration.

---

## 1. System Architecture & Invariant Rules (Permanent)

### A. Hosting & Feed Architecture Flexibility (Provisional Option 1)
- **Current Mode (Provisional — Option 1: 100% Static GitHub Pages + Scheduled Feed Refresh)**:
  - The deployed frontend (`src/App.tsx`, `src/components/MoodlePanel.tsx`, `vite.config.ts`) runs **100% statically** with zero live backend dependency (`./data/news.json`, `./data/news-fallback.js`, and `./data/feed.xml`, relative `base: './'`).
  - `app.html` is the editable Vite HTML template. Running `npm run build` compiles the classic IIFE bundle (`assets/flightwire.js`, `assets/flightwire.css`) and syncs the compiled static files (`index.html`, `assets/`, `data/`, PWA icons, `sw.js`) into the repository root so both GitHub Pages (`main` branch root) and opening `index.html` locally (`file://`) work out of the box.
  - A free GitHub Actions workflow (`.github/workflows/deploy-pages.yml`) runs every 12 hours (`cron: '0 */12 * * *'`), executes `npm run refresh:news` (`scripts/refresh-news.ts` -> `public/data/news.json`, `public/data/news-fallback.js` & `public/data/feed.xml`) and `npm run build`, and commits/pushes the refreshed static bundle to `main` for GitHub Pages (`https://powerforcemotiondrive-pixel.github.io/GSEA_flightwire/`).
- **Provisional Status — Open to Future Migration**:
  - **IMPORTANT**: This Option 1 GitHub Pages + scheduled Action setup is explicitly provisional and **may change in the future** (for example: switching to manual/weekly curated briefings only, direct ENAC Moodle/server hosting, a static SCORM snapshot, or re-enabling `server.ts` on a dedicated Node host).
  - Do not hardcode domain assumptions or remove `server.ts` / `src/server/feedAggregator.ts` unnecessarily so migrating between static GitHub Pages, Moodle, and live server hosting stays effortless.

### B. Static Subpath & Offline Readiness
- Always keep `base: './'` in `vite.config.ts` and relative paths (`./data/...`, `./src/assets/images/...`, `./pwa-...`) so builds work both on `https://powerforcemotiondrive-pixel.github.io/GSEA_flightwire/` and behind LMS paths.
- Keep `.nojekyll` in the repository root and generated inside `dist/`.

### C. Build & Verification Pipeline
- Run `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) after code changes before committing or pushing.
- Run `npm run refresh:news` locally whenever you want an immediate manual snapshot in `public/data/news.json` and `public/data/feed.xml`.

### D. Mandatory Pre-Implementation Response & Approval Gate
- **No Direct Changes Without Prior Response**: ALL questions, requests, or suggested modifications from the user require a thorough review, report, and recommendation from the AI assistant **BEFORE** implementing any changes.
- **Proceed / Ignore Prompt**: Every proposal or review must conclude with an explicit prompt asking the user whether to **proceed (`PX`) or ignore/adjust**.
- **Tiered On-Demand Detail Protocol (Default Ultra-Concise)**: Default to brief 1–3 line confirmations for routine actions, builds, backups, or approvals unless more detail is requested.

### E. Plain English & Global B2 Accessibility (Zero Academic Jargon & No 'Faculty')
- Keep student-facing copy clear, direct, and accessible at B2 level.
- **Strict Prohibition of the Term 'Faculty'**: Never use `"faculty"` across any UI labels, headings, documentation, or responses. Always use `"Teachers"`, `"Teaching Team"`, `"Teaching Staff"`, or `"Course Administration"`.
- **Semester 3 Terminology**: Never use `"Aeronautical English"` in Semester 3 context; use **`Technical English`** or **`AT`**.

### F. Static Deployment Guard & Atomic Commit/Push
- Whenever instructed to `"Commit"` or `"Commit changes"`, verify `npm run lint && npm run build` passes and execute **both** `git commit` AND `git push origin main` together in one step.

### G. Student Privacy, Zero PII & Invisible Copyright
- **Strict Codebase Anonymity**: Never store student names, PII, or API secrets in Git (`node_modules/`, `dist/`, `.env`, `*.zip` stay in `.gitignore`).
- **Authorship Attribution**: Protected under French IP Code (Articles L.111-1 & L.121-1 CPI) for **Phil PARRIS** (ENAC — Département LH / LAN).

### H. Automated Project Backups (`backupf` / `backup flightwire` & `backup:all`)
- **`backupf` / `backup flightwire` Trigger**: Bundles a dated archive into `/Users/philparris/Documents/moodle_backups/GSEA_flightwire/` (`GSEA_FlightWire_backup_YYYY-MM-DD_HHhMM.zip`).
- **`backup:all`**: Runs `node scripts/backup.cjs all` across all configured ENAC GSEA projects and confirms paths and archive sizes.

### I. Sandbox Safe-Testing Protocol (`sandbox` Trigger)
- **`sandbox <idea>` Trigger**: Visual, layout, and cross-hub navigation experiments must never alter live `main` production deployments; stage cross-hub UI tests in `GSEA_Global/moodle-preview.html` or test deep changes on a local Git branch until approved (`PX`).
