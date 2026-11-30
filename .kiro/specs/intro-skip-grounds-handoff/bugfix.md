# Bugfix: Intro Skip control and intro → Grounds handoff

Date: 2026-11-27. Scope is limited to two confirmed bugs in `initGateCinematic()` in `src/js/main.js`. No assets, ghost code, CSS or markup changed.

## Bug 1: Skip control never shown

**Current behavior:** `#skip-cinematic` exists in `index.html` and is styled in `gate-cinematic.css`, but `initGateCinematic()` forced it to `hidden` and `disabled` and attached no click handler. Visitors could not skip the gate video.

**Expected behavior:** Skip is hidden before playback. It appears only while the gate video is actually playing. Clicking it continues the existing sequence at its next step (the crawling Coroner scene). Skip hides again after it is clicked, after the video ends or errors, and in every later intro stage.

**Unchanged behavior:** The video asset (`assets/opening-scene.mp4`), the crawling, Coroner and arrival scenes, their dialogue and timers, reset and restore-arrival handling.

**Fix:** Remove the forced `disabled`. Add `syncSkip()`, which shows Skip only when `stage === 'gates'` and the video is neither paused nor ended, and bind it to the video's `playing`, `pause`, `ended` and `error` events. Clicking Skip calls the existing `showArrival()`. That function already pauses the video, hides Skip and starts the next scene.

## Bug 2: Intro handoff bypassed the responsive Grounds scene

**Current behavior:** The arrival action (`#approach-mausoleum`) called `showScene('mausoleum')`. Visitors skipped the live responsive `#grounds` scene, so the Ghost V2.1 encounter logic never ran on Grounds after the intro.

**Expected behavior:** The handoff routes to `#grounds`. Ghost V2.1 runs there unchanged. Grounds → Mausoleum and Mausoleum Back → the same `#grounds` element keep working.

**Unchanged behavior:** Ghost artwork, movement, scheduling and scene scope. Router `go()`, including the existing `fromBack` rule for Mausoleum → Grounds.

**Fix:** The arrival action sets stage `grounds` and calls `showScene('grounds')`. The `showArrival()` re-entry guard lists `grounds` in place of the former `mausoleum` stage.

## Tasks
- [x] 1. Inspect intro, router, Grounds scene, ghost engine and existing checks
- [x] 2. Apply the minimal fix in `src/js/main.js`
- [x] 3. `node --check src/js/main.js`
- [x] 4. Headless Chrome browser verification (temporary script, removed afterwards)
  - [x] 4.1 Desktop 1280×800, Skip path
  - [x] 4.2 Mobile 360×740, Skip path
  - [x] 4.3 Mobile 360×740, natural video end
- [ ] 5. Tablet width and manual visual review (not done in this pass)

## Verification results (2026-11-27)
Run against `scripts/dev-server.mjs` with the repository's CDP driver. All 36 checks passed:
- Skip hidden before playback. Skip visible during playback (63×44 px desktop, 57×44 px mobile, inside the viewport).
- Clicking Skip (at about 0.3–0.4 s) paused the video and moved to stage `arrival` with the crawling-Coroner art shown. Skip then hid. The `<source>` still pointed to `assets/opening-scene.mp4`.
- Natural path: Skip hid after the video ended.
- Skip stayed hidden in the arrival stage, and no ghost canvas was created during the intro.
- The handoff activated `#grounds` with hash `#grounds` and a loaded plate: `cemetery-coroner-back-to-camera.png` on desktop and `cemetery-coroner-mobile.jpg` at 360 px portrait.
- Ghost: a MutationObserver on `#wraith-flight-layer` recorded a `.ghost-encounter-canvas` insertion while the scene was `grounds`, about 1.41 s after the click in all three runs. That matches the fog transition length, after which the engine starts its first encounter.
- Grounds → Mausoleum worked. Mausoleum Back returned to the identical `#grounds` element with the same responsive plate.
- No console errors.

## Limitations
- `scripts/smoke-intro.mjs` and `scripts/check-intro-freeze.mjs` target an older intro (`gate-opening.mp4`, `#coroner-continue`, `is-film` classes, a `sequence` array). They do not match the current intro, so they were not used as evidence. The freeze baseline was not re-recorded.
- The checks confirm that an encounter canvas was created. They do not visually judge the ghost motion. The ghost code was not changed.
- Tablet width, real touch devices and reduced-motion mode were not exercised in this pass.

## Correction — 2026-11-28: single cemetery route

**Why:** Bug 2 above routed the intro to `#grounds`. That created a second cemetery scene beside the responsive Coroner-facing-the-Mausoleum arrival scene already shown in `#cemetery`. The owner reported the duplicate. The owner's second screen recording could not be opened in this session (no video decoder available), so the correction follows the owner's written description and the code.

**Expected behavior:** `#cemetery` is the only cemetery scene after the intro. Approach the Mausoleum opens `#mausoleum` directly. Mausoleum Back returns to `#cemetery` arrival with the same responsive desktop/mobile image. Skip stays. Ghost V2.1 runs on the cemetery arrival only (not during the gate, crawl or Coroner stages) and still runs in the Mausoleum.

**Change:**
- `index.html`: removed the `#grounds` section. Nav "The Cemetery", Mausoleum Back and Journal return now target `cemetery`.
- `src/js/main.js`: the arrival action sets stage `mausoleum` and calls `showScene('mausoleum')`. The stage is published through a `crypto-graveyard:introstage` event. The `restore-arrival` handler accepts `detail.force` so returning from the Mausoleum or Journal shows arrival even if the intro did not run in this session.
- `src/js/world/world.js`: removed the grounds controller, route and title. `#grounds` and unknown hashes fall back to `#cemetery`. Mausoleum → cemetery keeps the `fromBack` rule. `restore-arrival` carries `force` when coming from the Mausoleum or Journal.
- `src/js/world/ghost-encounters.js`: `GHOST_SCENES` is now `cemetery` and `mausoleum`. In `cemetery`, `allowed()` also requires `introStage === 'cemetery-arrival'`. The engine reacts to `crypto-graveyard:introstage`.
- Left on disk, unused: `src/js/world/scenes/grounds.js`, `.grounds*`/`.room-grounds`/`#grounds` CSS and the `sound.js` scene list. No artwork, mobile layout, book, evidence board, sounds or other scenes changed.

**Verification (2026-11-28):** `node --check` passed for the three changed scripts. A temporary headless-Chrome script outside the repo, run against a temporary dev server on port 8095, passed 18 of 18 checks at 1280×800 and 360×740: no `#grounds` element; Skip visible during the gate video; no ghost canvas during gate, crawl or Coroner stages; a ghost canvas appears on cemetery arrival; arrival art is `cemetery-coroner-back-to-camera` (desktop) and `cemetery-coroner-mobile` (mobile); Approach opens `#mausoleum`; Mausoleum Back returns to `#cemetery` with `is-cemetery-arrival` and the same art.
**Limitations:** Tablet width, real touch devices and reduced motion not tested. `verify-world.mjs`, `smoke-intro.mjs` and `check-intro-freeze.mjs` still reference `#grounds` or older intro details and were not updated or used. Ghost motion was not judged visually.
