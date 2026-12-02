# Implementation tasks

## Kiro planning artifacts
- [x] Create requirements spec from the approved decisions and current source tree.
- [x] Review design and task plan against requirements before implementation is considered complete.
- [x] Record a short implementation log with the Kiro spec, important decisions, and validation results for submission evidence.

## Product implementation
- [x] Connect Mausoleum graves directly to the matching casebook and ensure hover/focus preview clears on leave and Escape.
- [x] Preserve the ten-page responsive casebook, case identity, page numbering, safe source links, and existing page-turn controls.
- [x] Replace source matching with one case-specific cause-and-effect Evidence Room using verbatim clue cards from the case timeline and warning signs. Keep citation hyperlinks in the casebook.
- [x] Make a clue open in a full-screen parchment reader with an explicit Select card action; allow mouse, keyboard, and touch selection of the second clue.
- [x] Preserve correct links as red threads, explain incorrect direction or mismatches, allow retries, persist progress, and complete only after all curated case links are found.
- [x] Add torn-paper cards, shuffled positions stable during an attempt and randomized on return, a desktop/tablet no-scroll board, mobile scrolling with a two-column option when space permits, and progressive idle clues after 90 seconds.
- [x] Show the lantern Professor/parchment completion scene, with Back to Mausoleum as the primary next action.
- [x] Stop outgoing video during room transitions and retain the persistent sound, scare, and exit controls.
- [x] Keep corner-wraith entrances optional, irregular, and reduced-motion aware without full-screen flashes.
- [x] Keep all case research, citations, backup assets, and gate media untouched in this implementation pass. Historical note: the inactive `data/cases/celsius.json` copy was later removed in the owner-approved 2026-12-02 repository cleanup; `celsius-network.json` remains active.

## Verification and delivery
- [x] Run the case-data and all-case structural validators; correct issues introduced by this revision.
- [x] Exercise all eight live Evidence Lab cases, clue-card dialog, first/second card selection, correct thread persistence, reversed-link feedback, unrelated-link retry, and no-source-card presentation.
- [x] Check 360, 390, 768, and 1280 widths for Evidence Lab readability and document overflow. Confirm mobile clue scrolling and two-column threshold behavior.
- [x] Retain prior verified phone and desktop review of grave art and the fixed summary strip.
- [x] Create a runnable ZIP in `outputs/` and provide the preview link, test results, limitations, and next steps.

## Deferred until the final polish pass
- [ ] Redesign the gate-opening/logo/crawler sequence and closing film transitions after the rest of the site is approved.
- [ ] Host on the final domain only after the user approves the finished preview.
