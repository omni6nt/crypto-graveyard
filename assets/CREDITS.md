# Asset Origins and Notices

This page records where the project's visual and media assets came from. The project owner identifies the generated scene and interface artwork below as AI-created with ChatGPT or Gemini; the exact tool used for each individual image was not retained.

## AI-created project artwork

| Files | Origin |
|---|---|
| `casebook-back-cover.png`, `casebook-front-cover.png`, `casebook-reference.png`, `casebook-cover-reference.png`, `casebook-scene-background.png` | AI-generated for Crypto Graveyard with ChatGPT or Gemini, as identified by the project owner |
| `cemetery-environment.webp`, `coroner-case-closed.png`, `enter-gate-stone.png`, `case-closed-reference.png` | AI-generated for Crypto Graveyard with ChatGPT or Gemini, as identified by the project owner |
| `mausoleum/room.png`, `mausoleum/grave.png`, `mausoleum/nominate.png` | AI-generated for Crypto Graveyard with ChatGPT or Gemini, as identified by the project owner |
| `evidence-room/verdict.png` | AI-generated for Crypto Graveyard with ChatGPT or Gemini, as identified by the project owner |

## Format conversions (not new artwork)
| Files | Origin |
|---|---|
| `mausoleum/room.webp` | Lossless, pixel-identical WebP conversion of `mausoleum/room.png`, made with Sharp/libwebp on 2026-12-01 to load faster. Not new artwork: the original PNG is kept, and its source and license attribution above apply unchanged. |
| `mausoleum/grave.webp` | Lossless, pixel-identical WebP conversion of `mausoleum/grave.png`, made with Sharp/libwebp on 2026-12-01 to load faster. Not new artwork: the original PNG is kept, and its source and license attribution above apply unchanged. |
| `mausoleum/nominate.webp` | Lossless, pixel-identical WebP conversion of `mausoleum/nominate.png`, made with Sharp/libwebp on 2026-12-01 to load faster. Not new artwork: the original PNG is kept, and its source and license attribution above apply unchanged. |
## Owner-provided assets

| Files | Origin |
|---|---|
| `mausoleum-art.png`, `professor-crawling-still.png`, `professor-lantern-closeup.png`, `cemetery-coroner-back-to-camera.png` | Images supplied by the project owner |
| `evidence-board-reference.png`, `evidence-room/board.png` | Evidence-board artwork/reference supplied by the project owner |
| `professor-crawling-mobile.jpg`, `professor-lantern-mobile.jpg`, `cemetery-coroner-mobile.jpg`, `case-closed-coroner-mobile.jpg` | Approved mobile artwork supplied with Responsive Coroner Demo V1 |
| `ghosts/ghost-spirit-0.webp`, `ghosts/ghost-spirit-1.webp`, `ghosts/ghost-spirit-2.webp` | Supplied in the project owner's Ghost Animation V2.1 ZIP |
| `gate-closed-landscape.jpg`, `gate-closed-portrait.jpg`, `opening-scene-landscape.mp4`, `opening-scene-portrait.mp4`, `closing-scene-landscape.mp4`, `closing-scene-portrait.mp4` | Images and videos supplied by the project owner |
| `transition/page-pull.wav` | Supplied with the project owner's book-transition prototype ZIP |
| `audio/haunted-graveyard-ambience.mp3` | User-provided audio supplied by the project owner on 2026-12-01 as `joelfazhari-haunted-graveyard-ambience-sound-for-halloween-loopable-170880.mp3`. Copied unchanged and renamed. Used as the looping ambience bed behind the Sound button. Original creator per the supplied filename: joelfazhari. License terms were not supplied with the file. |

## Logos, fonts and software notices

- Case logos and their source notes are in `assets/logos/` and `assets/logos/logo-provenance.md`. The Evidence Room copies came from the project owner's logo package. Company marks remain identified with their respective companies in the provenance notes.
- `fonts/JollyLodger-Regular.ttf` and `evidence-room/JollyLodger-Regular.ttf` use the SIL Open Font License; the license text is included beside the fonts.
- `fonts/harry-p.ttf` is the Harry P typeface from DaFont; its listing describes it as free. See [the font listing](https://www.dafont.com/harry_p.font).
- The vendored page-turn library under `assets/vendor/grabfold/` retains its MIT license file.
- `favicon.svg` is a small project interface icon.
## Ghost encounter sound cues
| Files | Origin |
|---|---|
| `audio/ghostly-breath-alesiadavina.mp3` | "Eerie Ghostly Breath 1 (Vol 001)" by AlesiaDavina, 13 seconds, from [Pixabay](https://pixabay.com/sound-effects/horror-eerie-ghostly-breath-1-vol-001-158346/). Pixabay Content License. Supplied by the project owner on 2026-12-01 and stored as supplied; the file itself is not edited. Used only for the short apparition ghost encounter: `src/js/world/sound.js` plays a 2.2–2.8 second excerpt starting 0.15 seconds into the recording, with fades, at runtime. Played only while the Sound button is on. |
| `audio/ghostly-passing-alesiadavina.mp3` | "Ghostly Passing" by AlesiaDavina, from [Pixabay](https://pixabay.com/sound-effects/horror-ghostly-passing-466704/). Pixabay Content License. Supplied by the project owner on 2026-12-01 and stored as supplied; the file itself is not edited. Used for the wanderer, watcher and procession ghost encounters (one cue per encounter, one for the whole procession), with fades at runtime. Played only while the Sound button is on. |
