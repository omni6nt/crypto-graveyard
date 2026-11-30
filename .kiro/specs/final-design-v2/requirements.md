# Requirements: Final Design V2 visual integration

## Introduction

The project owner approved a final visual design, supplied as `Crypto-Graveyard-Final-Design-V2.zip`. The ZIP is a visual reference only. It is an older, isolated copy of the app and must not replace the repository. This spec covers merging the approved visual layer into the current vanilla HTML/CSS/JS app with the smallest possible change.

## Requirements

### R1. Visual layer
**User story:** As the owner, I want the approved V2 look applied to the current app.
1. `src/css/design-lab.css` from the ZIP is added unchanged as the last visual cascade layer.
2. It is linked after `responsive-coroner.css`, so it wins the cascade. Every existing stylesheet link stays.
3. The type scale, buttons, focus rings, Mausoleum, Evidence Room, verdict and book rules from the file apply to the running app.

### R2. Preserve current behavior and assets
1. Jolly Lodger (local file), the palette, all existing artwork, current case research and the eight investigations are unchanged.
2. Mausoleum interactions, the Jolly book, page curl, Evidence Room cards and connections, ghost V2.1 behavior, navigation and history, sound and video, and saved progress are unchanged.
3. The `<picture>` mobile switches for the crawling, Coroner and cemetery art, and the responsive Coroner wrappers, stay in `index.html`.
4. No fonts, assets, features, dependencies, framework or build step are added. No old ghosts return.

### R3. Reference JS is compared before adoption
1. Each ZIP script is compared with the active source. ZIP copies that are older than the repo (storage key `cg.designlab.v1`, page-curl hand-off, verdict transition, mobile verdict picture, typing skip) are not adopted.
2. The ZIP's `fitBoard` change to `evidence-room.js` is adopted only if it improves the Evidence Room layout and does not break drag, tap, threads, mobile layout, the verdict image, hints, reset, back or saved progress.
3. Audio, video and navigation logic are not changed.

### R4. HTML changes are minimal
1. Only changes that the CSS needs or that fix a named defect are made to `index.html`. The `role="region"` on the persistent controls (an `aria-label` on a plain `div` is invalid) is the only candidate beyond the stylesheet link.

### R5. Verification and honesty
1. Existing validators and `node --check` run on changed JS.
2. The local preview is screenshotted at 360, 390, 768 and 1280 px, with page-overflow checks, for the book, Mausoleum and Evidence Room.
3. Screenshots are compared with the reference's CSS intent. Discrepancies and technical limits are reported. Unverified items are stated, not claimed.
4. `docs/kiro-log.md` records the actual files, checks and unverified items.
5. No tests or dependencies are added. No commit, push or new checkpoint is made.

### R6. No internal scrolling on tablet and desktop (added after owner review)
1. At 768x1024 and 1280x800 the Evidence Room board has no internal scrollbar. All six cards, the logo and the controls are fully visible, with no overlap and no clipped text.
2. Scrolling stays on phones (360 and 390 px): the stacked board is unchanged.
3. Drag, tap-connect, thread lines, clue, reset, zoom, saved progress and return to the book keep working.
4. `design-lab.css`, the mobile Coroner pictures and the verdict picture are not changed. No stale ZIP JS is imported.
5. Where the board cannot fit (short screens), the board scrolls and says so on screen instead of clipping.
### R8. Responsive entrance and exit media (owner-approved amendment, 2026-11-28)
This supersedes R3.3 ("audio, video and navigation logic are not changed") for the entrance and exit films only. Audio stays muted, and navigation logic is unchanged.
1. Desktop and landscape screens play the landscape entrance and exit clips. Portrait screens up to 1024 px wide play the portrait clips. The choice is made each time a film starts.
2. Before playback, only the index of the clip for the current orientation is fetched. The other orientation's file is never requested unless the device rotates.
3. While the exit film starts, the departure room stays opaque void-black until that run's first real frame is shown. The old cemetery art and the previous run's last frame are never visible.
4. A film that fails, or stops with neither playback nor download progress for 12 s, returns the visitor to the entrance. A slow film that is still downloading is not cut off.
5. Exit clips are fast-start. A lossless remux is allowed only if dimensions, duration, end-to-end decoding, the audio track and sampled decoded frames are identical, and cold-cache start-up does not regress. The signed originals are kept outside the repo.
6. Dialogue, timings, Skip, ENTER, transitions, ghosts, navigation, reduced-motion behaviour and all video fallbacks are preserved. All videos stay muted, and legacy media are kept.
