# Crypto Graveyard Project Readiness Log

This log records repository cleanup, design-reference decisions, integration work, and checks needed before the project is prepared for GitHub or submission. Append dated entries as work progresses. Keep decisions and verified results separate from open questions.

## Working baseline

- **Canonical project folder:** `crypto-graveyard-full` in the Kiro workspace.
- **GitHub repository:** `omni6nt/crypto-graveyard`.
- **Current Git state:** local migration branch based on the current `origin/main` commit; project changes remain uncommitted and unpublished.
- **Safety copy:** the earlier `kiroween` folder remains untouched. Use `crypto-graveyard-full` as the only active working folder.
- **Current local preview:** `http://127.0.0.1:8092/` serves the canonical folder.

## Working rules

1. Trace each runtime asset reference before classifying a file as unused. Include references assembled from case data, CSS, module code, `picture` sources, and generated filenames.
2. Separate active application files from reference material, backups, duplicate project copies, and temporary probes.
3. Do not remove anything until it is classified and recoverable. Preserve a dated safety copy before cleanup.
4. Record each cleanup decision with the paths, reason, and validation performed.
5. Treat the upcoming layout ZIP as a design and responsive-behavior reference. Inspect it first, record its rules for typography, spacing, positioning, and mobile/tablet/desktop behavior, then integrate only the agreed methodology into the current project.
6. Preserve current research, case data, Ghost V2.1, the page-curl transition, approved mobile Coroner art, and other working features unless the user explicitly changes their scope.
7. Keep GitHub changes local until the file list is reviewed and the user authorizes the publish step.

## Log entries

### 2026-11-26 — Readiness log started

- **Purpose:** Prepare one professional, reviewable project folder before final layout integration and GitHub publishing.
- **Verified:** Compared `kiroween` and `crypto-graveyard-full`. The latter is the canonical Kiro folder and contains the later Ghost V2.1 and page-curl work. The four approved mobile Coroner images and responsive refinements were integrated into it. Desktop artwork remains available.
- **Verified checks:** Mobile preview at 390 × 844 selected the portrait Coroner and cemetery artwork with no horizontal overflow. Desktop preview at 1280 × 800 selected the original cemetery artwork with no horizontal overflow. JavaScript syntax checks and the case-data validator passed.
- **Cleanup audit:** 91 files are present under `assets`. A simple filename scan did not find direct source references for 24; these are review candidates only, not confirmed-unused files. Some active assets use generated paths. No cleanup deletions or moves have been made.
- **Items for the cleanup inventory:** old ghost/coroner artwork candidates, the replaced crawling video, duplicate casebook/data folders, backup snapshots, and temporary probe scripts. Confirm each against runtime references and preserve an archive before moving anything.
- **Waiting on:** User’s final-layout ZIP. Its content and instructions have not been inspected yet.
- **Publishing:** No commit or push has been made. The project still contains local uncommitted changes; exclude temporary and duplicate material from the eventual reviewed commit.

### Upcoming entry template

#### YYYY-MM-DD — Short task name

- **Decision:**
- **Files changed or moved:**
- **Reason:**
- **Validation:**
- **Still open:**

### 2026-11-27 — Safe repository housekeeping

- **Scope:** active crypto-graveyard-full project folder only. No other project folders were touched.
- **Safety copy:** copied the exact candidate files to the sibling folder crypto-graveyard-full-cleanup-safety-2026-11-27 before moving them. SHA-256 matched for each copy and archived file.
- **Organized:** ten obsolete root-level ZIP overlay/install notes moved under docs/archive/legacy-install-guides/; four one-off scripts/tmp-probe-*.mjs diagnostics moved under docs/archive/kiro-probes/. docs/archive/README.md explains these are historical records, not current run instructions.
- **Ignore rules:** added a root .gitignore for generated dependencies/build outputs, local secrets, OS/editor debris, and preserved legacy backup snapshots. These files were not deleted.
- **Preserved:** casebook-backup/, Crypto-Graveyard-Casebook-Update/, research backups, reference art, and all application assets remain in place.
- **Application impact:** no HTML, CSS, JavaScript application modules, case content, artwork, audio, or video changed. No application tests were run for this housekeeping-only pass.
- **Still open:** runtime asset candidates and backup folders require a fuller reference audit before any future removal. No commit or push.

### 2026-12-02 — Confirmed unused-file cleanup

- Removed 33 tracked files confirmed unused or superseded, freeing 19,039,522 bytes (18.16 MiB). This includes 22 image, font, and case-data files (19,024,590 bytes) and 11 obsolete archive documents (14,932 bytes). The working assets folder is now 71 files (114.37 MiB).
- Consolidated the Evidence Room's byte-identical logos, board artwork, and Jolly Lodger font onto the existing canonical assets. Updated runtime paths, warm-up references, and the Evidence Room validator.
- Removed the stale inactive `celsius.json` record; `celsius-network.json` remains active. Updated the validator and Kiro spec to reflect the later owner instruction.
- Removed the historical `docs/archive/` setup guides after confirming the app and current instructions do not reference them. Updated the README.
- Preserved all active assets, original intro/outro videos, their current delivery copies, Kiro specs/logs, and ignored local test artifacts. No application tests were run, and no commit, push, or deploy occurred.
- The owner directed and approved this cleanup. The implementation was made in the shared repository workspace; Kiro was used for a read-only review and did not author the cleanup edits.
- Kiro identified the root `vlc-help.txt` dump and its own temporary ignored scan script as cleanup debris. The scan script was removed; Windows still reports the VLC dump as locked, so it remains untracked and is excluded from this commit. Candidate files still referenced by runtime code, specs or development checks were retained.
