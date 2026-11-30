# Implementation Plan: Ghost Animation V2.1

- [x] 1. Inspect the ZIP (README, ghost.js, ghost.css, three images only) and the old engine, toggle, layer and router hooks
- [x] 2. Copy the three images to `assets/ghosts/` and add the `assets/CREDITS.md` row (provenance unknown)
- [x] 3. Create `src/js/world/ghost-encounters.js` (silent; four behaviors; 25–60 s schedule; single timer and canvas; cleanup paths)
- [x] 4. Remove the old engine and `playEffect('apparition')` from `world.js`; wire the new engine to the Scares toggle, `activate` and `go`
- [x] 5. Replace the old wraith CSS in `world.css` with the canvas rule
- [x] 6. Checks: `node --check` on both modules; Node test of `nextDelay`, `pose`, `planEncounter`; static search for audio code and leftover old-engine references
- [ ] 7. Browser lifecycle check (attempted; the harness stalled after its first check and was stopped, so no browser result counts)
  - [ ] 7.1 Encounters appear in grounds and mausoleum and look right at 360 px, tablet and desktop
  - [ ] 7.2 No encounter or timer in the cinematic, book, evidence, theatre, case-closed or departure
  - [ ] 7.3 Scares off, hidden tab and reduced motion clear everything; on again schedules exactly one timer
  - [ ] 7.4 Clicks and taps pass through; controls stay above; no scroll or layout shift
  - [ ] 7.5 Mobile frame rate during a procession

## Owner-approved follow-up — 2026-11-27
- [x] Fix behavior selection so Wanderer, Apparition, Watcher and Procession each retain their own motion instead of being converted to Procession by the group-count roll.
- [x] Shuffle behavior types in a four-encounter cycle, avoiding repetition until each motion has appeared once.
- [x] Keep multi-ghost encounters exclusive to Procession, with two to four spirits.
- [x] Start the first encounter immediately after entering Grounds or Mausoleum when an approved ghost image is ready and navigation has finished.
- [x] Preserve the recurring 10–18 second delay, short encounter duration, silent output, and Grounds/Mausoleum-only scope.
- [ ] Verify the live browser shows each of the four motions and that the first ghost appears immediately on Grounds and Mausoleum at desktop and mobile sizes.

**Partial browser result (2026-11-27):** A fresh desktop Grounds preview showed an active ghost canvas and a spirit entering from the frame edge shortly after route entry. The art now preloads during engine setup. This confirms the initial encounter path is active, but not frame-accurate timing or all four motion types in the browser; mobile and Mausoleum visual checks remain open.

## Scene-scope correction — 2026-11-28
- [x] Move Ghost V2.1 from the removed `#grounds` scene to the `#cemetery` arrival scene only; keep Mausoleum ghosts.
- [x] Gate cemetery ghosts on intro stage `cemetery-arrival` so none appear during the gate, crawl or Coroner stages.
- [x] Headless check at 1280×800 and 360×740: no ghost before arrival; a ghost canvas appears on arrival.
- [ ] Visual review of ghost motion on the arrival scene and the Mausoleum (not done).
