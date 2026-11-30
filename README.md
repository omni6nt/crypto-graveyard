# Crypto Graveyard

Where Failed Projects Rest in Peace.

Crypto Graveyard is a Halloween-themed educational investigation of eight well-documented crypto collapses and failures. You pass through the cemetery gate and meet the Coroner. Then you pick a grave in the Mausoleum, read that case's autopsy report, and connect the clues on the Evidence Room board to reach the cause of death.

The eight cases are FTX, Mt. Gox, Terra / LUNA, BitConnect, OneCoin, Three Arrows Capital, Celsius Network and Thodex.

This is an educational project, not financial advice. A case appearing here is not, on its own, a finding of fraud.

## Run it locally

The site is plain HTML, CSS and JavaScript. There is nothing to install and no build step. It needs to be served over HTTP so the browser can load the case data:

```powershell
node scripts/dev-server.mjs 8125
```

Then open `http://127.0.0.1:8125/`. Any free port works. Opening `index.html` straight from the file system will not load the cases.

## How the research is handled

Each case record in `data/cases/` cites its sources. Each claim is labelled as a court finding, an official statement, a documented fact, a reported claim, an allegation or analysis, so allegations are not presented as findings. Every case records a research cutoff date, and anything that happened after that date is not covered.

The research is not equally mature across all eight cases. Check `docs/research/FINAL-VERIFICATION-STATUS.md` before quoting any claim as settled.

## Current limitations

- Sound is switched off for now, and all videos play muted.
- The Nominate a Corpse form sends submissions to the project owner's inbox through FormSubmit, an external form service. It has been tested, and test nominations reached the inbox. Whether a message lands in the inbox or a spam folder depends on the receiving mail provider. Setup notes are in `docs/FORM-SUBMISSION-SETUP.md`.
- Some artwork does not yet have a source and licence entry in `assets/CREDITS.md` or `assets/logos/logo-provenance.md`. The affected files are listed under "What is in the repository" below.
- Progress is saved only in your browser's local storage. There are no accounts and no server.
- Automated browser checks ran in headless Chrome. The site has not been tested in Safari or Firefox, or on physical phones and tablets.

## What is in the repository

- `index.html`: the page the app starts from.
- `src/`: the JavaScript modules and stylesheets.
- `data/cases/`: the eight case records, with their sources.
- `assets/`: artwork, logos, fonts, video and the vendored page-turn library (`assets/vendor/grabfold/`, MIT licence). `assets/CREDITS.md` and `assets/logos/logo-provenance.md` record the source and licence of the assets they list. Several art files, including the casebook, Mausoleum and Evidence Room images, do not have an entry yet.
- `docs/research/`: the case research notes and their review status.
- `docs/kiro-log.md`: a dated record of how Kiro was used, what was checked and what is still open.
- `.kiro/`: the project's Kiro steering files and specs.
- `scripts/`: the local server, the case-data validators and two media tools.
- `docs/archive/`: old setup guides, kept for reference only.

## Checks

Run these from the project root with Node.js 18 or later:

```powershell
node scripts/validate-case-data.mjs
node scripts/validate-all-cases.mjs
node scripts/validate-remaining-cases.mjs
node scripts/validate-final-pack.mjs
node scripts/validate-evidence-room-v21.mjs
```

They check the structure of the case data, not whether each source says what is claimed.

The two media tools need Node.js 22 or later and a local Chrome or Edge:

- `node scripts/inspect-media.mjs [video-path] [frame-output-dir]` reports a video's length, size and whether it decodes.
- `node scripts/faststart-mp4.mjs <input.mp4> <output.mp4>` moves an MP4's index to the start of the file without re-encoding.

## Licence

The code is released under the MIT licence (see `LICENSE`). Assets keep their own terms, as recorded in `assets/CREDITS.md` and `assets/logos/logo-provenance.md`.
