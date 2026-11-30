# Crypto Graveyard — batch work log

Date: 2026-11-27
Project: `work/crypto-graveyard-full`
Scope: Execute approved batches 1–8 in order, verify each, and preserve the existing design, case research, user assets, and progress. No commit or push.

## Batch 1 — Sound pause

**Request:** Keep the sound palette out of this pass and silence site/video audio without deleting sound assets.

**Result:** Existing global mute gate remains active; the sound control is hidden; intro and exit video audio remains muted. Audio files and effect code are retained for later sound planning.

**Verification:** Chrome preview on the local server showed the silent intro playback path and no sound control. Source review confirmed the mute gate and `muted` video attributes. No audio was removed.

**Status:** Complete for the temporary silent phase. A future sound-design pass is still needed.

## Batch 2 — Grounds and Mausoleum navigation

**Request:** Make Mausoleum return to the same Grounds scene used by the normal arrival, not an alternate cemetery image. Keep exit wording consistent.

**Change:** Mausoleum-to-Grounds navigation marks the return as a direct back route so stale route-stack entries cannot select a different grounds scene. The control is labelled “Back to the Cemetery”; the global control reads “Exit Graveyard”.

**Verification:** In Chrome at a compact viewport, followed Grounds → Approach the Mausoleum → Back to the Cemetery. The route returned to `#grounds`, showed the canonical Grounds scene and Coroner approach panel, and retained the “Exit Graveyard” control.

**Status:** Complete for the in-app Mausoleum back control. Browser-level history behavior was not separately stress-tested.

## Batch 3 — Evidence puzzle reset, positions and feedback

**Request:** A new attempt should not retain solved threads after refresh or re-entry; clues should change positions; tap-to-connect should work; temporary notices should clear.

**Change:** Evidence links are no longer persisted. A new room mount starts with zero links; persistent case progress is left alone. Card order and positions are shuffled per mount. Clues replace the previous clue and clear after 12 seconds or user action. Feedback clears after its timer. The completion callback receives the active links. Root activity listeners are now removed on disposal.

**Verification:** Chrome compact preview: tapping two related pins drew a red thread and advanced the count to 1/5. Reloading the same `#lab/ftx` URL returned to the Evidence Room with 0/5 and no old thread. A fresh load showed a different card order. All eight case evidence records passed structural validation, but I did not manually solve all eight boards in the live browser in this pass.

**Status:** Core reset and touch path verified; full all-case end-to-end solving remains unverified.

## Batch 4 — Ghost encounters

**Request:** Keep the approved V2.1 ghost art and movement, always active in the Grounds and Mausoleum, with shorter waits and appearances. Do not add sound or a toggle.

**Change:** The current encounter engine uses only `assets/ghosts/ghost-spirit-0.webp` through `ghost-spirit-2.webp`, scopes encounters to Grounds and Mausoleum, and no longer exposes a scare toggle. Delay is 10–18 seconds; encounter count is 1–4; behavior and speed vary; encounter durations are short (2.2–8 seconds depending on behavior).

**Verification:** Deterministic Node check passed 4,000 generated encounter plans, 1,000 delay-range samples, and the two-scene scope. The live preview stayed on Grounds for one maximum wait interval, but the available browser automation did not expose a visual capture confirming the ghost itself appeared. Visual timing/placement is therefore source-and-engine verified, not visually signed off.

**Status:** Code and deterministic checks pass; live visual encounter confirmation remains open.

## Batch 5 — Intro sequence and gate controls

**Request:** No Skip control; preserve the current gate art/video; show the crawling Coroner, close-up Coroner dialogue, then the Grounds Coroner panel and wait for the visitor to click Approach.

**Change:** Skip remains hidden and disabled and has no active skip handler. Existing intro logic flows from gate video through the crawling image and dialogue, close-up Coroner and dialogue, then the back-to-camera Grounds image and dialogue. Approach remains user-triggered. No gate or intro artwork was changed.

**Verification:** In Chrome, clicking ENTER played the intro flow and reached the Grounds arrival state with the Coroner record dialogue and Approach button; clicking Approach reached the Mausoleum. The intermediate scenes were checked in source but were not separately paused and visually captured. The final state did not auto-navigate into the Mausoleum.

**Status:** Flow verified to the arrival state; per-frame artwork and dialogue timing were not visually captured in this pass.

## Batch 6 — Text, book indicators and feedback controls

**Request:** Keep one clear page indicator, use consistent exit wording, make Cause of Death visually clear, and avoid hiding book information at compact sizes.

**Change:** The extra live page label is visually hidden while remaining available to assistive technology, leaving the on-book folios as the visible page number. The Cause of Death action is red and now animates into view when all required links are connected; reduced-motion settings disable that animation. The Mausoleum-specific exit wording override was removed.

**Verification:** In Chrome, opening the FTX book showed one page indicator (“PAGE 1 OF 10”); advancing showed “PAGE 2 OF 10” and the Background page content. Compact Mausoleum snapshot showed “Exit Graveyard” and “Back to the Cemetery”. The full completed-board verdict reveal was not manually driven in this pass.

**Status:** Indicator and compact navigation verified; full verdict animation and every book page at every breakpoint remain unverified.

## Batch 7 — Nomination delivery and response

**Request:** Visitors submit a nomination to the project owner by email and can receive a follow-up.

**Finding:** The form already contains the Formspree submission path, but `src/js/world/scenes/nomination-config.js` has an empty `nominationEndpoint`. The UI correctly reports that no email was sent when delivery is unconfigured.

**Verification:** Inspected the submit guard and configuration. No live form was submitted and no visitor data was sent.

**Status:** Blocked on the owner configuring a real email form endpoint and notification/reply handling. No private mail credentials were added. The current site cannot send or receive follow-up until this service is configured.

## Batch 8 — Repository cleanup

**Request:** Make the project folder more professional and remove unused implementation clutter without losing useful work or assets.

**Change:** A read-only scan found 91 asset files and eight filename-level zero-reference candidates. Six clearly unused legacy font/logo files were moved, not deleted, into `assets/reference-archive/unused-fonts/` and `assets/reference-archive/alternate-logos/`. `logo-provenance.md` remains as source documentation; the old Mausoleum art remains archived. No app-referenced asset was removed. Existing backups/history remain intact.

**Verification:** Follow-up source search found no production references to the moved font or alternate logo files. The application source tree and user research/media assets were preserved.

**Status:** Conservative cleanup completed. This was not a claim that every file in the repository is now essential; the repository still includes historical references, verification screenshots, specs, and source assets deliberately kept for audit/recovery.

## Overall verification

- JavaScript syntax checks for the changed modules: passed.
- Case lock, case data, remaining case, Evidence Room V2.1, and final-pack validators: all passed.
- Eight cases remain structurally valid. These checks do not verify every historical statement against its source.
- Browser checks were on local Chrome at compact dimensions for the routes listed above. Firefox, WebKit, physical mobile devices, complete keyboard coverage, all eight complete puzzle solutions, visual ghost playback, and a full browser console/network audit were not completed here.
- No commit or push was made.

## Kiro activity

Kiro was used for a read-only review of the modified navigation, puzzle reset/shuffling, and ghost code. It reported all eight case graphs have six cards and five valid edges. Its Git status inspection stopped on Windows' “dubious ownership” guard, so Kiro did not produce source edits or a complete diff. Source changes in this pass were made directly and are not represented as Kiro-authored changes.

## Ghost behavior follow-up — 2026-11-27

The user reported seeing only left-to-right drift and asked for all four V2.1 motions to work, with the first encounter starting immediately on Grounds. Root cause confirmed in the planner: random group-size selection replaced most non-procession behavior plans with Procession. Fixed by retaining each selected behavior and generating groups only for Procession, using two to four spirits. A shuffled behavior cycle guarantees each of Wanderer, Apparition, Watcher, and Procession appears once per four encounters. First encounter now starts after artwork is ready and navigation is idle; repeat delay and encounter durations are preserved. Browser visual confirmation is pending. No sound was added and no commit/push was made.
### Ghost behavior follow-up — 2026-11-27

Preloaded the three approved spirit images when the encounter engine initializes, so the first Grounds encounter can begin on entry without waiting for image downloads. Ghosts remain invisible outside Grounds and Mausoleum. The user's shorter encounter duration and the 10–18 second repeat cooldown are unchanged.

The live desktop Grounds preview showed an active ghost canvas and a spirit entering from the edge after route entry. The browser check did not capture all four motion types individually or verify mobile/Mausoleum visually. Deterministic planner checks passed for all four types, their correct one-versus-two-to-four spirit counts, the shuffled cycle, immediate first delay, and repeat-delay bounds. No commit or push.
