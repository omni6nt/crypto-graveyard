# Design: Final Design V2 visual integration

## Findings from inspection

The ZIP was read in place with a read-only .NET archive reader. Nothing was extracted. After line-ending normalization, the ZIP differs from the repo as follows.

| File | ZIP vs. current repo | Decision |
|---|---|---|
| `src/css/design-lab.css` | Absent from the repo | Adopt unchanged (R1) |
| `index.html` | Links `design-lab.css`; has `role="region"` on `#persistent-controls`; lacks the responsive-coroner link and the three `<picture>` wrappers | Add only the link and the role. Keep the pictures and the link |
| `src/js/world/evidence-room.js` | Adds `fitBoard`, `er-scroll-note`, `movedCards`. Lacks the repo's verdict `<picture>` | Evaluate in the browser. If adopted, merge only the board-fit pieces into the repo file |
| `main.js`, `storage.js`, `world.js`, `archive.js`, `evidence-controller.js` | ZIP is older (isolated storage key, old curl hand-off, old verdict transition, no mobile typing skip) | Do not adopt |
| Data, scripts, assets, docs, vendor | Equal to the repo or older/stale | Do not adopt |
| `review.html`, `IMPLEMENTATION.md`, `DESIGN-LAB-README.md` | Reference docs | Read as data only. Their notes list pending checks, which this spec re-runs |

The ZIP's own notes say its browser run was blocked and that it has no visual sign-off.

## Approach

1. Copy `design-lab.css` byte-for-byte from the ZIP to `src/css/design-lab.css`.
2. Add `<link rel="stylesheet" href="src/css/design-lab.css">` immediately after the `responsive-coroner.css` link.
3. Add `role="region"` to `#persistent-controls`.
4. Run the app and measure the Evidence Room with the CSS alone. Then trial the `fitBoard` merge. Keep it only if the desktop board shows all six cards with no overlap and the interaction checks still pass.
5. Fix any collisions with `responsive-coroner.css` in `design-lab.css` only if needed. Prefer no edit to the approved file.

## `fitBoard` evaluation rules

- Compact (under 768 px): no inline height or positions, so the existing mobile CSS rules apply.
- Desktop: positions apply only until the visitor drags a card (`movedCards`) or zooms.
- The `ResizeObserver` loop must settle, because the same height gives no new resize event.
- Saved connections, hints, reset and back do not touch layout state.
- The verdict `<picture>` in the repo's `verdictView` is kept.

## Risks

- `design-lab.css` uses many `!important` rules. They could override `responsive-coroner.css` for the dialogue or the art. Check by screenshot.
- Its button rule targets `.cinematic__skip` and `.cinematic-enter`, so the entrance controls change look.
- Chrome headless via the existing CDP helper has stalled before (see the ghost spec). Browser results count only if the output is seen.

## Revision 2: measured board fit (no scrollbar on tablet/desktop)

Measured before the change: the 2-column board needed 746 px at 1280x800 (515 px available) and 794 px at 768x1024 (748 px available). Three rows of cards cannot fit.

`fitBoard` in `evidence-room.js` now picks a layout by measurement:
1. **2 columns x 3 rows** with the large logo hub between the columns (the existing layout). Used when it fits (for example 1920x1080).
2. **3 columns x 2 rows** with the logo as a 48 px strip between the rows. Used when layout 1 does not fit. Classes `er-strip` and `er-tight` on `.er-field` switch the styling.
3. On cards at least 330 px wide (`er-tight`), the "EVIDENCE nn · kind" label moves into the 44 px band next to the Move and pin buttons, saving about 18 px per row.
4. If a layout fits, the viewport's inline `overflow-y` is `hidden` and the scroll note is hidden. If nothing fits, the board scrolls and the note says so.
5. Phones: `resetFit()` clears every inline width, height, hub style, class and overflow, so the CSS stack applies. Zoom or a dragged card stops auto-layout and restores scrolling, as before.

Styling lives in `evidence-room.css`, scoped with `#evidence` and `min-width:768px`, so it beats `design-lab.css` without editing it.

## Revision 3: responsive entrance and exit media (R8)
- **Clip selection:** `src/js/world/responsive-video.js` picks the clip from `data-landscape-src`/`data-portrait-src`, using the Coroner stills' media query `(orientation: portrait) and (max-width: 1024px)`. `primeResponsiveVideo()` sets `src` first and only then raises `preload` to `metadata`. The reverse order resumed the suspended landscape fallback `<source>`, so portrait devices downloaded both exit clips.
- **Priming:** the entrance clip is primed after window `load` while the entrance is idle. The exit clip is primed when Exit becomes usable (`introstage` = `cemetery-arrival`, or a `scenechange` to a room).
- **Exit cover:** `departure.js` adds `is-film-active` and `is-film-pending` on each Exit. Pending is cleared by `requestVideoFrameCallback` on a frame with media time under 1.5 s, with a `timeupdate` fallback. A run token prevents a stale reveal. `rooms.css` makes the room and video background `#100d16`, hides `.scene-camera`, and sets the video to `opacity:0` while pending.
- **Stall fallback:** the existing `error` → entrance fallback now also covers 12 s with neither playback nor `progress` events. Hidden-tab time is not counted.
- **Fast start:** `scripts/faststart-mp4.mjs` moves `moov` after `ftyp` and shifts each `stco`/`co64` entry by its `mdat`'s move. It self-verifies byte identity of every other box, and it refuses fragmented or unsupported files.
- **Unchanged:** `index.html` markup (beyond the earlier responsive data attributes), `world.js`, dialogue, Skip and navigation.
