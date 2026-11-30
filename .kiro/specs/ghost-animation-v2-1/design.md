# Design Document: Ghost Animation V2.1

## Inspection findings

**Old engine (`src/js/world/world.js`):**
- The old engine was `clearApparition`, `scheduleApparition` and `setApparitionScene`, plus the `MAX_WRAITHS` and `WRAITH_SCENES` constants.
- It created `<img class="corner-wraith">` sprites of `assets/corner-wraith.png` in `#wraith-flight-layer`, driven by CSS keyframes in `src/css/world.css`.
- It ran in six scenes: grounds, mausoleum, theatre, book, evidence and case-closed.
- Each wave called `playEffect('apparition')`. That is the only ghost-specific sound trigger.

**Toggle:** `#apparition-control`, stored as `state.apparition` (default `true`) in `storage.js`. Its visible label is set in `world.js` ("Wraiths on/off"). Both are unchanged.

**Layer:** `#wraith-flight-layer` is `position: fixed; inset: 0; z-index: 100; pointer-events: none`, with `aria-hidden="true"`. The control rail `.persistent-controls` has z-index 120, so the layer sits below the controls. It is reused unchanged.

**Router hooks:**
- `activate(name)` runs on every scene change.
- `go()` sets `busy` for the whole transition and releases it in `finally`.

**ZIP (only README, `ghost.js`, `ghost.css`, `art/spirit-0..2.webp` read):**
- The three sprites are 733×1100, 900×1089 and 900×985 WebP, each with an alpha channel (VP8X alpha flag set).
- `ghost.js` provides the motion formulas for wanderer, apparition, watcher and procession.
- It also provides robe ripple drawn in 64 horizontal bands, plus blurred trailing echoes.
- Excluded from `ghost.js`:
  - its synthesized audio (`audio()`, `AudioContext`, panner, delay);
  - its status text and demo buttons;
  - its background switcher;
  - an unused `fallen` branch.
- `ghost.css` is for the demo page only; nothing from it is used.

## Behavior reference

The user mentioned a pasted integration spec. No such text reached this session, so the behavior reference is the user's request plus the V2.1 README and `ghost.js`.

## Architecture

New module `src/js/world/ghost-encounters.js`:
- `createGhostEncounters({ layer, isEnabled, isNavigating })` returns `{ setScene, refresh, interrupt, dispose }`.
- `allowed()` requires all of the following: the scene is grounds or mausoleum; Scares is on; the tab is visible; reduced motion is off; and the layer exists.
- `refresh()`: if not allowed, calls `interrupt()`; otherwise schedules a timer only if no encounter is running and no timer is pending. This makes repeated calls safe.
- `setScene(name)`: on a different scene, calls `interrupt()` and then `refresh()`.
- `schedule()` waits `nextDelay()` (25–60 s), then `begin(randomBehavior)`.
- `begin()` re-checks `allowed()`. It reschedules if the router is busy or no image has loaded. Otherwise it appends one `<canvas class="ghost-encounter-canvas" aria-hidden="true">` to the layer and starts `requestAnimationFrame`.
- `draw()` stops on `!allowed()`. When the encounter ends, it removes the canvas and schedules the next encounter.
- Every frame resizes the canvas to the layer size at a device pixel ratio capped at 2.
- The engine listens to `visibilitychange` and the reduced-motion `change` event, and calls `refresh()` on both.

`world.js` wiring:
1. Create the engine with `isEnabled: apparitionEnabled` and `isNavigating: () => busy`.
2. The Scares toggle click calls `ghosts.refresh()`.
3. `activate()` calls `ghosts.setScene(name)`.
4. `go()` calls `ghosts.interrupt()` when it sets `busy`, and `ghosts.refresh()` in `finally`.

## Motion (adapted from `ghost.js`)

| Behavior | Duration | Motion |
|---|---|---|
| Wanderer | 9–11 s | x from one side to the other, bobbing y, slight tilt; fade in over the first 20%, out over the last 24% |
| Apparition | 3 s | eased `q = t^1.85`; size grows 0.23 → 1.65 of the base height and never stops growing; opacity `smooth(t/.2)·smooth((.94−t)/.29)`, i.e. 1 at 65%, 0 at 94% |
| Watcher | 6–7.5 s | at x = 0.5 ± 0.42 (frame edge, partly off-screen on narrow screens), slight sway; peak opacity 0.6 |
| Procession | 11–13 s | 3–5 spirits; each has its own side, start (0–0.3), span (0.55–0.8, always ending by 1), lane, size, bob frequency and phase |

Changes from the prototype:
- Sizes use `base = min(viewport height, 1.25 × viewport width)`, so portrait phones get smaller ghosts.
- Echoes use a 40 px-tall copy of each image, scaled up. This gives a blur without a per-frame `ctx.filter`.
- The ripple uses 48 bands instead of 64, and is driven by elapsed seconds so ripple speed does not depend on encounter length.
- Under reduced motion the engine shows nothing, instead of the prototype's stationary fades, because the request requires cleanup on reduced motion.

## Audio

None. The engine imports nothing from `sound.js`. The old `playEffect('apparition')` call was removed. The `'apparition'` branch inside `sound.js` (shared module) was left in place but is no longer called.

## Files

| File | Change |
|---|---|
| `src/js/world/ghost-encounters.js` | New engine |
| `src/js/world/world.js` | Old engine and its sound trigger removed; engine wired to toggle, `activate`, `go` |
| `src/css/world.css` | `.corner-wraith` rules and three wraith keyframes removed; `.ghost-encounter-canvas` rule added; reduced-motion rule retargeted |
| `assets/ghosts/ghost-spirit-0..2.webp` | Copied byte-for-byte from the ZIP's `art/spirit-0..2.webp` |
| `assets/CREDITS.md` | One row for the three images |

Unchanged: `index.html`, `sound.js`, `storage.js`, the control's markup and labels, and `assets/corner-wraith.png`. The PNG is now unused but was left in place.

## 2026-11-27 behavior-selection correction

The original planner selected a random group count for every behavior and converted most multi-ghost plans into `procession`. This meant the requested Apparition or Watcher was replaced by another crossing motion in 75% of plans. The correction keeps the selected behavior, reserves groups for Procession, and uses a shuffled behavior cycle to make each of the four motions appear during every four encounters. The first encounter is queued immediately after approved ghost images are ready and navigation is idle; the recurring 10–18 second wait and encounter durations stay unchanged.

**First-sighting follow-up (2026-11-27):** Ghost artwork now preloads during engine setup, while the intro remains excluded by the scene allowlist. This removes image-download time from the first Grounds/Mausoleum encounter path.

**Scene-scope correction (2026-11-28):** The "grounds" scene no longer exists. Encounters run on the cemetery arrival scene (`#cemetery`, only once the intro stage is `cemetery-arrival`) and in the Mausoleum. `allowed()` additionally requires `document.body.dataset.introStage === 'cemetery-arrival'` while the scene is `cemetery`, and the engine listens for `crypto-graveyard:introstage` to start or stop. Motion, scheduling, artwork and silence are unchanged. See `.kiro/specs/intro-skip-grounds-handoff/bugfix.md`.
