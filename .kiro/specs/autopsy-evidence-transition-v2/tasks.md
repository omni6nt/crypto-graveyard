# Implementation Plan: Autopsy to Evidence Room Transition V2

Plain HTML, CSS and ES modules. No dependency, build step, commit or push.

## Tasks

- [x] 1. Inspect router, handoff handler, sound system and relevant CSS (Requirement 1)
- [x] 2. Add the `curl` transition kind to `go` in `src/js/world/world.js` (no veil, no waits, no arrival animation)
- [x] 3. Add `playFile(url)` to `src/js/world/sound.js` using the shared master gain
- [x] 4. ~~Create `src/js/world/page-curl-snapshot.js`~~ Created, then deleted: capture exceeded its 800 ms budget in the owner's live preview (`#book/ftx`) and the visitor stayed on the book
- [x] 5. Create `src/js/world/page-curl-transition.js` (guards, overlay, curl, thread, audio, cancellation, cleanup, fallback)
- [x] 5a. Revision: curl the live book scene with a per-frame clip, roll and back face instead of a snapshot; add `navigateDirect()` so every non-deliberate exit ends in the Evidence Room
- [x] 6. Create `src/css/page-curl-transition.css` and link it in `index.html`
- [x] 7. Replace the click handler in `archive.js`; remove dead leaf-flip and SVG-thread CSS from `evidence-lab.css`
- [x] 8. Add `assets/CREDITS.md` entry for `page-pull.wav` (provenance unknown) and the `docs/kiro-log.md` entry
- [x] 9. `page-pull.wav` is present at `assets/transition/page-pull.wav` (copied outside Kiro)
- [ ] 10. Browser verification (not done)
  - [ ] 10.1 The last page visibly curls away and reveals the Evidence Room at 360 px, tablet and desktop widths; thread starts at the button and reaches the edge
  - [ ] 10.2 All eight cases: route `#lab/<id>`, same case in the Evidence Room, one history entry, browser Back and "Back to the book" return to the same case
  - [ ] 10.3 Reduced motion: no overlay or audio, direct navigation; toggle during a run
  - [ ] 10.4 Rapid repeated clicks: one navigation, one overlay
  - [ ] 10.5 Cleanup after resize, back during run, forced capture failure and audio failure: no overlay, `inert`, disabled button or `is-curl-handoff` left
  - [ ] 10.6 Sound on and off, mute during playback, and audio quality by ear
  - [ ] 10.7 Re-entering after returning shows the current book page, not an earlier snapshot
- [ ] 11. Automated tests for Requirement 13 (not written)
