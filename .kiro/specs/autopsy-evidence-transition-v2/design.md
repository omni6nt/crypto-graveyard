# Design Document

## Overview

The final book page's "Open the Evidence Room" button now runs a page curl. The controller switches the real router to the Evidence Room, keeps the live book scene on top of it, and clips the book away from the right edge each frame, drawing a shaded roll and the page's back face at the fold. A crimson thread runs from the clicked button to the curl's leading edge, which starts at the viewport edge. Route, history, focus and back navigation come from the existing `ctx.go`, called once per activation.

**Revision 2026-11-25:** the first version used a `foreignObject` snapshot. In the owner's live preview (`#book/ftx`) the capture exceeded its 800 ms budget and the visitor was left on the book. The snapshot approach was removed (see "Live-scene curl" below).

No framework, npm dependency, build step, backend or external service is added.

## Inspection findings (Requirement 1)

Read for this feature: `src/js/world/world.js`, `archive.js` (`endOfRecordPage`), `sound.js`, `index.html` (scene markup and stylesheet order), and the `.app-scene`, `.world-veil`, `.is-thread-pulling` and handoff rules in `components.css`, `world.css` and `evidence-lab.css`. Prototype files read: `README.txt`, `curl.js`, `demo.js`, `transition.css`, `transition-audio.js`. `CODEX-INTEGRATION-PROMPT.md` was not read. `page-pull.wav` could not be read with the available file tools (see Audio).

### Router (`world.js`)
- `go(name, params, options)` is the only navigation path. It returns `false` if `busy`, sets `busy` for its whole run, calls `controller.prepare()`, then `activate()` (toggles `app-scene--active`, `aria-hidden`, `inert`, dispatches `crypto-graveyard:scenechange`), pushes one history entry via `hashFor` (`#lab/<id>`), and focuses the scene heading.
- `transition` kinds `fog`, `grave`, `dusk` and `thread` cover the stage with a timed veil (560 to 1100 ms) before the swap and wait 820 to 1200 ms after. A veil would hide the room behind the curl, so a new kind, `curl`, was added: no veil, no waits, no arrival animation. `activate` and `prepare` are unchanged. The evidence controller has no `enter`, only `prepare` and `leave`.
- Back (`popstate`) and the Evidence Room's "Back to the book" both call `go`, so they work unchanged.
- `ctx.isBusy()` is the only busy signal; `ctx.currentScene()` reports the active scene.
- `.app-scene` has CSS transitions on opacity and transform (about 0.65 s and 0.9 s). The curl overlay's stylesheet turns these off while it runs, so the Evidence Room is fully visible as the page peels back.

### Handoff handler (`archive.js`)
The old click handler (a WAAPI page rotation, an SVG thread with a bead, timers, then `ctx.go(..., {transition:'thread'})`) is replaced by one call to `startEvidenceCurl`. Button markup, `data-case`, `aria-label`, the `pointerdown` guard and copy are unchanged. The dead `.is-following-thread` and `.handoff-thread-flight*` CSS in `evidence-lab.css` was removed.

### Sound (`sound.js`)
Sound is synthesized only: one lazily created `AudioContext`, one `master` gain (0 or 0.55), `enabled` state, no volume control beyond that. There was no file playback, so one export, `playFile(url)`, was added. It fetches and decodes once, plays through the shared `master`, returns `{stop()}`, returns `null` when sound is off, and logs and plays nothing on load or decode failure. It creates no second context and adds no toggle. Muting ramps `master` to 0, so playback follows the existing setting.

## Prototype use (Requirement 1.3)

| Prototype | Adopted | Excluded |
|---|---|---|
| `curl.js` | Cylindrical strip geometry; strip draw loop; three-pass thread stroke with slack-then-pull | Its colors (`#a62d28`, `#d36a55`, `#827967`, `#160909`). Thread uses Blood red `#8E252B`; shading uses Void black; page back uses Aged parchment; highlight uses Bone ivory at low alpha |
| `demo.js` | Order of operations only: prepare destination, lock button, play cue, curl, clean up | The hand-drawn `texture()` approximation, standalone page, BitConnect content, sound toggle |
| `transition-audio.js` | Stop-before-play and swallow-rejection pattern | The `Audio` element; replaced by `playFile` on the shared context |
| `transition.css` | Full-viewport, pointer-events-none canvas layering | Colors and the standalone page styles |

## Files

| File | Change |
|---|---|
| `src/js/world/page-curl-snapshot.js` | Created, then **deleted** in the revision (capture timed out in the live preview) |
| `src/js/world/page-curl-transition.js` | New. `startEvidenceCurl`, `fold`, `geometry`, live-scene clip, roll, thread, state, cleanup, guaranteed navigation |
| `src/css/page-curl-transition.css` | New. Overlay, roll and back face, thread canvas, keeps the leaving book scene visible above the room while it is clipped |
| `src/js/world/archive.js` | Click handler replaced; import added |
| `src/js/world/world.js` | `curl` transition kind in `go` (three guarded blocks) |
| `src/js/world/sound.js` | `playFile` added |
| `index.html` | One stylesheet link |
| `src/css/evidence-lab.css` | Removed dead leaf-flip and SVG-thread rules |
| `assets/transition/page-pull.wav` | Supplied asset, now present in the workspace (copied outside Kiro) |
| `assets/CREDITS.md`, `docs/kiro-log.md` | Entries added |

## Flow

1. Click. Ignore if a transition is active or `ctx.isBusy()`.
2. If reduced motion: direct navigation (`ctx.go('evidence', {id}, {transition:'thread'})`). No overlay or audio.
3. Measure the book scene's box and the button's center. Build `div.curl-overlay[aria-hidden=true]` with a roll strip, a back-face strip and a full-viewport thread canvas. Add `is-curl-handoff` to `body` and `curl-leaving` to the book scene. Draw frame 0 (no clip, roll off-screen), disable the button and set `inert` on the book.
4. `await ctx.go('evidence', {id}, {transition:'curl'})`. The Evidence Room becomes the real active scene. The book stays painted on top because `curl-leaving` overrides the inactive scene's hidden styles. The router sets history and focus.
5. Start the audio cue (if sound is on) and run the curl for 1550 ms. A timer guarantees release if `requestAnimationFrame` stalls in a hidden tab.
6. Cleanup (always, in `finally`). Then, unless the visitor went elsewhere on purpose (Back, another route), make sure the Evidence Room is active (see Guaranteed navigation).

## Live-scene curl (Requirement 3, revised)

No snapshot is taken. The page that curls away is the real book scene. Each frame, with fold position `a = w − (w + πr)·t` and roll radius `r = 0.15·w` (both from the prototype's `curl.js`):

- the book scene gets `clip-path: inset(0 (w − a)px 0 0)`, so everything right of the fold is removed and the Evidence Room shows through;
- the roll strip (`r` wide, parchment with Void-black shading) sits at `a`;
- the back-face strip covers `[2a + πr − w, a]`, where the prototype geometry lays the rolled-over page back down;
- the thread runs from the button's center (carried along by the same geometry) to the curl's leading edge, which starts at the right viewport edge, with the prototype's slack-then-pull motion.

**Limitation:** this is a clip-and-roll, not a texture-mapped curl. The page content is not drawn bending around the cylinder; it is cut at the fold under a shaded roll. The back face is a plain parchment tint. A faithful texture-mapped curl needs a raster of the scene, and the only plain-stack capture tried (`foreignObject`) failed in the owner's browser.

## Guaranteed navigation

The old fallback could leave the visitor on the book. `navigateDirect()` now:
1. returns if the Evidence Room is already active;
2. calls `ctx.go(..., 'thread')`; returns if it succeeded;
3. waits up to 3 s for the router to stop being busy, then tries again;
4. as a last resort sets `location.hash = #lab/<id>`, which the router's existing `popstate` handler turns into a normal navigation.

It runs for reduced motion, for any exception, when the `curl` navigation is refused, and after cancellation by resize or a reduced-motion change. It does not run if the visitor pressed Back or another route took over during the curl.

## Interruption and cleanup

State is a single `run` object; only one can exist (`active`). Triggers: reduced-motion `change`, `resize` (only if the size actually changed), `popstate`, and a `crypto-graveyard:scenechange` whose target is not `evidence`.

| Trigger | Before navigation | After navigation |
|---|---|---|
| reduced motion, resize | cancel, navigate directly once | stop curl, clean up |
| popstate, route change | cancel, no navigation | stop curl, clean up |

`cleanup()` is idempotent. It cancels the animation frame and timers, stops audio, removes the overlay (and with it the thread), removes `curl-leaving` and forces a style flush while scene transitions are still off (so the book cannot fade back in over the room), then removes the clip and `is-curl-handoff`, removes listeners, and, only if the book is still the active scene, removes the `inert` it added, re-enables the button and restores focus to it when focus was on it or was lost. It never moves focus after a successful navigation; the router's heading focus stands.

## Audio

`playFile('assets/transition/page-pull.wav')` runs once per curl when sound is on, and is stopped in cleanup. A missing file, failed fetch or failed decode logs a console warning and the curl continues silently.

The file is now at `assets/transition/page-pull.wav` (copied outside Kiro; Kiro's file tools cannot copy binaries). Provenance is recorded in `assets/CREDITS.md` as unknown beyond the prototype README's statement that it is synthesized.

## Accessibility

Overlay is `aria-hidden`, `pointer-events: none`, not focusable, and hidden by CSS under `prefers-reduced-motion`. The Book scene is `inert` during the run. The curl uses only palette colors and shows no text. Motion is one monotonic page peel over about 1.5 s with no flashing and no sudden luminance change. The button keeps its existing accessible name and size.

## Testing

No automated tests were written or run for this feature (the work environment had no terminal). Requirement 13 is therefore not met; see the tasks list and the log for the verification still owed.
