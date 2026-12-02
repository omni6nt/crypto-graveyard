# Implementation log

## Evidence Room user revision · 2026-11-24

- Replaced the visible source-matching layout with one batch of torn clue cards drawn from each case's existing timeline and warning signs. Source documents remain in the Casebook only.
- Cards are shuffled together. Desktop and tablet place all eight cards on a single board; a selected card opens in a full-screen parchment dialog with complete text and an explicit Select card button. A second selection checks the cause/effect direction. Correct links persist and draw red threads; incorrect links offer retry guidance.
- Mobile shows a scrollable single column and changes to two columns at widths where that fits. Clue and interface type use the bundled Jolly Lodger face at larger responsive sizes. The book handoff thread now travels past the viewport edge.
- Added curated cause/effect pairs for each case using existing record entries. These pair definitions are a product learning model and should receive a final human factual review before launch.
- Structural checks run after these edits: `node --check src/js/world/archive.js`, `node --check src/js/world/world.js`, `node scripts/validate-case-data.mjs`, and `node scripts/validate-all-cases.mjs`; all passed. The validators confirm structure and references, not independent fact-checking or publication approval.
- Live preview checks covered all eight cases: each rendered eight cards, zero source cards, and four defined cause/effect links; the 1280 by 900 view had no document overflow. At 360, 390, 768, and 1280 CSS pixels, the page had no horizontal or vertical document overflow and Jolly Lodger was active at responsive sizes. Phones scroll inside the clue list; the 768 and 1280 layouts show all cards together.
- Interaction checks opened a full clue dialog, selected a first card, secured a correct cause/effect connection with a persistent red thread, gave a direction hint for a reversed link, and gave retry guidance for an unrelated pair without changing progress. The 390-pixel clue dialog opened in view and showed complete text.
- Case-specific pairs are explicitly mapped in `archive.js`. They are tied to the existing records but should receive a human review before public launch, especially for event relationships that can be interpreted as contributing factors rather than a single direct cause.

## Shared project workflow

The Kiro spec and the running project are in this same folder. Kiro planning artifacts are under `.kiro/specs/crypto-graveyard-evidence-lab-experience/`. Changes made to the project files are therefore immediately visible to both Kiro and Codex. No branch merge or ZIP-to-ZIP merge is needed for this working copy.

## Decisions applied

- The Mausoleum grave opens its matching casebook directly.
- The casebook's final page opens one Evidence Lab for that same case.
- The Evidence Lab is one case-specific red-thread activity derived from sourced timeline entries and warning signs. It matches the clues to the case's source records. The casebook still carries all ten pages of the full research record.
- A visitor can select a claim then a source, or drag a source to a claim. A correct connection is saved locally. The case completes after every displayed section has a valid supporting source.
- Completion displays the supplied lantern Professor image and a parchment note with Back to Mausoleum.
- Existing examination data remains in the project, but the old quiz is no longer the active casebook path.
- The separate full screen wraith flash stays removed. Existing optional corner wraiths remain, and the gate-opening/closing redesign stays deferred.

## Work and validation

- Updated the casebook-to-Evidence-Lab route and case-specific URL handling.
- Added local persistence for matching progress and a safe version-one state migration.
- Added the project stylesheet for the evidence board, drawn red threads, completion card, and complete-image Mausoleum fit.
- Fixed the grave summary as a fixed parchment strip under the full-width artwork. It appears in one reserved location, not over the grave image.
- Reworked the board grid to fit within the viewport, shortened clue fragments, kept source hyperlinks clear and clickable, and preserved secured connections after a wrong match.
- Restored the bundled Harry P display face and kept the book logo marks in muted ink tones; page content remains available within the page area when it exceeds a single spread.
- Corrected the arrival text to say “The fallen are kept” and moved the mobile Professor summary and action into a clear bottom anchored stack.
- Fixed the Evidence Lab entry text so navigation parameters cannot appear as `[object Object]`.
- Ran `node --check` on the changed world scripts.
- Ran `node scripts/validate-case-data.mjs` and `node scripts/validate-all-cases.mjs`. All indexed cases passed the structural checks; the validator reports 48 source records and 48 legacy examination items. These checks confirm structure and references, not independent fact-checking or publication approval.
- Used the live preview to verify the ENTER gate and opening film, arrival dialogue, direct Mausoleum action, all eight graves, the fixed bottom summary, an FTX casebook and all ten pages, and the Evidence Lab.
- Verified a correct connection is secured and a later incorrect one leaves the saved correct threads in place while showing retry guidance. Confirmed the full Evidence Lab has three short clue groups and no page overflow at 360, 390, 768, or 1280 CSS pixels.
- Inspected the grave artwork and summary strip at phone and desktop widths. The complete 16:9 art remains visible on phones over a blurred, enlarged atmospheric fill; the fixed summary reserves its own bottom strip.
- Ran JavaScript syntax checks and the case-data, all-case, and final-pack structural validators. All passed. These checks confirm structure and references, not independent fact-checking or publication approval.

## Not yet verified

- The preview uses simulated viewport sizes, not a physical phone or tablet.
- Source hyperlinks were kept as links, but every external source page and the gate closing loop were not individually opened in this pass.
- The repository's headless browser helper did not complete its browser launch, so the interface checks were performed in the live preview rather than claimed as a complete automated UI run.
- Kiro Spec artifacts are included for submission evidence. The code edits in this pass were applied in the shared project workspace; this log does not claim that Kiro's agent authored those changes.
- The legacy check-intro-freeze.mjs helper is stale for the current intro: it looks for removed JavaScript markers and old asset names, so it stops before comparing its baseline. The manual live-preview intro check completed instead.

## Evidence Lab design revision · 2026-11-24

- Replaced the three-topic setup/collapse/failure matcher with one timeline-led investigation built only from each case's existing timeline, warning-sign and source records. Each case presents 6 to 8 eligible clue cards and every source card; legal and research labels remain visible.
- Cards use torn parchment edges and shuffled placements. Their positions stay fixed during an attempt so an accepted red thread remains visually attached, then reshuffle when the visitor returns to the lab.
- Added a small-screen clue/source switch so visitors work with one readable list at a time. Selecting a clue opens the source list; saved matches remain marked on both cards.
- Added the progressive “Need a clue?” control, which rings after 90 seconds idle and offers case-specific hints without making a match or changing progress.
- The updated Kiro requirement/design/task files describe this revised scope. This work was edited in the shared Kiro project folder; the log does not claim Kiro's agent authored the changes.
- Live preview verification for this revision completed in the shared workspace at 360, 390, 768, and 1280 CSS-pixel widths. The document retained the selected width and height at each size, all 8 FTX clue cards and 9 source cards rendered, and the official FTX logo loaded.
- Verified clue selection switches to the source list on phone layout, incorrect matches explain the mismatch and allow retry, correct matches persist and draw a red thread, and dragging a card to its cited source also secures the match. The preview was tested in a simulated browser viewport; no physical phone/tablet or audio hardware pass is claimed.

## Loading speed stabilization · 2026-12-02

### Baseline measured with the Kiro browser harness

| Profile | Page load | LCP | Enter to video playing | Mausoleum artwork after approach |
| --- | ---: | ---: | ---: | ---: |
| Desktop, 10 Mbps | 3.19 s | 3.24 s | 130 ms | 656 ms |
| Mobile, 4 Mbps | 7.78 s | 7.83 s | 131 ms | 5.50 s |
| Mobile, 1.6 Mbps | 18.47 s | 18.54 s | 306 ms; one waiting event | About 9.00 s after the Mausoleum scene became active |

- The entry video used `preload="auto"` before the visitor entered. Baseline recording showed 1.3 seconds buffered at the 4 Mbps mobile profile and 3.2 seconds at desktop 10 Mbps; the video files are about 18.5–19.5 MB each.
- The active Mausoleum background and grave art were 1,528,658 and 1,585,674 bytes. At 1.6 Mbps, the measured 30-second artwork guard fired and the original dark fallback was shown while the art continued loading.

### Changes and follow-up checks

- Changed the closed-gate video priming to metadata only. Enter still selects the current-orientation film and begins `play()` from the user click; the original videos are unchanged.
- Added q92 WebP delivery copies for the existing Mausoleum images and wired the Mausoleum, grave cards, and warm-up tier to those copies. The originals remain in place. Room art fell from 1,528,658 to 238,924 bytes (84.4% smaller); grave art fell from 1,585,674 to 560,010 bytes (64.7% smaller). Combined, these two files use 2,315,398 fewer bytes (74.3% smaller). Chromium comparison at the same dimensions measured mean per-channel error below 1.3/255; the copies were also reviewed side by side.
- A fresh, unthrottled local browser check confirmed the closed-gate video was at `preload="metadata"` and still played after Enter, and the Mausoleum and grave artwork appeared without a blank fallback. The measured room transition was about 1.5 seconds after clicking Approach with the artwork pre-warmed during arrival. This is not a throttled before/after comparison.
- No Crypto Graveyard-origin console errors appeared in the local browser log. Chrome wallet-extension errors were present and are unrelated to the site.
- The after-change throttled automation did not complete: the headless Chrome process launched but its remote-debugging port did not become available. Therefore no after-change mobile LCP, bandwidth, or slow-network timing is claimed. The attempt did not modify site behavior beyond the documented changes.
- The live Vercel response headers were not measured because the workstation could not open the external HTTPS connection. No hosting cache configuration was changed.
- Kiro supplied the baseline measurement harness and baseline results. The source edits were applied in the shared repository workspace; this log does not claim Kiro's agent authored the code changes.
- Final repository checks: JavaScript syntax checks passed for `main.js`, `warm.js`, and `mausoleum.js`, and `git diff --check` passed. The all-case validator still reports the existing invalid `sourceType` on `thodex-src-005` plus a Thodex research-cutoff warning; this speed change did not touch case data.

### H.264 720p video compression trial and playback correction · 2026-12-02

- VLC's installed x264 encoder produced four 720p trial copies. The combined size was 10,147,760 bytes (9.68 MiB) versus the originals' 58,926,995 bytes (56.2 MiB), an 82.8% reduction. The copies are H.264/AVC, fast-start, and omit the audio tracks. They are now kept under the ignored `test-results/perf/rejected-h264-copies/` folder, not in the shipped `assets/` folder.
- The trial copies were rejected after direct Chrome playback: the video clock advanced from 0.86 s to 10.35 s while the displayed picture remained frozen on the Crypto Graveyard logo. `index.html` was restored to the four original MP4 references. On the original desktop intro, Chrome showed the gate open at 1.11 s. The originals remain unmodified.
- The black Exit screen was separately reproduced with the original outro: the departure scene became active, but the video stayed paused at 0 s and then returned to the entrance. Root cause: the navigation waits through the dusk transition before calling `play()`, outside Chrome's transient click activation.
- Added a muted `play()` request synchronously to the Exit button's click handler before navigation begins. Chrome then reported the original desktop outro playing at 0.25 s, showed the closed-gate frame, and returned to the entrance. In a 390×844 emulated viewport the original portrait intro played, Skip reached the existing Coroner dialogue and approach flow, and the Exit action selected the portrait outro and started playback. The full portrait outro visual sequence was not confirmed frame-by-frame.
- No commit, push, or deployment was made. The fixed local exit behavior and restored original video references still need a real-device and throttled-network check.

## Repository cleanup pass · 2026-12-02

- Removed 33 tracked files confirmed unused or superseded, freeing 19,039,522 bytes (18.16 MiB). This includes 22 image, font, and case-data files (19,024,590 bytes) and 11 obsolete archive documents (14,932 bytes). The working assets folder is now 71 files (114.37 MiB).
- Consolidated the Evidence Room's byte-identical logos, board artwork, and Jolly Lodger font onto the existing canonical assets. Updated runtime paths, warm-up references, and the Evidence Room validator.
- Removed the stale inactive `celsius.json` record; `celsius-network.json` remains active. Updated the validator and Kiro spec to reflect the later owner instruction.
- Removed the historical `docs/archive/` setup guides after confirming the app and current instructions do not reference them. Updated the README.
- Preserved all active assets, original intro/outro videos, their current delivery copies, Kiro specs/logs, and ignored local test artifacts. No application tests were run, and no commit, push, or deploy occurred.
- The owner directed and approved this cleanup. The implementation was made in the shared repository workspace; Kiro was used for a read-only review and did not author the cleanup edits.
- Kiro identified the root `vlc-help.txt` dump and its own temporary ignored scan script as cleanup debris. The scan script was removed. Removal of the VLC dump was attempted at the owner's request, but Windows reports that another process is using it; it remains excluded from this commit until that handle is released. Candidate files still referenced by runtime code, specs or development checks were retained.

## Current local follow-up · 2026-12-02

- The earlier frozen-frame compression trial above was rejected. A separate set of four smaller `*-web.mp4` files was later added and the intro/outro references in `index.html` now point to them. Their combined size is 7,909,814 bytes. This new set has not yet had a complete live-site or slow-network playback review; the earlier trial's Chrome result must not be treated as a test of these files.
- The closed-gate entrance still primes video metadata only, and the Exit click starts the muted outro before the dusk transition. These are local changes; this commit does not deploy them to Vercel.
- Added page-sized Autopsy Report copy for all eight cases and the book budget/card-coverage validator. Local validation passed for all eight cases. The check confirms declared source IDs, text budgets, and mechanical overlap with clue-card wording; it is not a substitute for a human play-through.
- Classified `thodex-src-005` as `primary`, matching its Justice Ministry source page. Updated the research-cutoff validator to flag invalid, future, or older-than-90-day dates instead of requiring one fixed date. Both case validators pass with the current Thodex cutoff.
- Updated the logo provenance register to match the eight marks loaded by the Mausoleum. Thodex's exact PNG origin and reuse terms are not documented and are marked unverified; the stale Theranos row was removed.
