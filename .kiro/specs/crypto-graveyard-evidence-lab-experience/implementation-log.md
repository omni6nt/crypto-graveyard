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
