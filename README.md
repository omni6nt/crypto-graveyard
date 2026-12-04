# Crypto Graveyard

**Live site:** https://crypto-graveyard-lake.vercel.app/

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

Each case record in `data/cases/` includes linked sources and labels that distinguish court findings, official statements, documented facts, reported claims, allegations and analysis. Each record also gives its research cutoff date.

## What's next

I want to grow the archive into sections that cover more of the crypto world, including exchanges, meme coins, fintech and trading. Visitors will be able to nominate projects for future investigations, with each case grounded in reliable records and sources. I also hope to add seasonal themes and continue improving load times across different devices and network speeds.

## Current limitations

- The Nominate a Corpse form sends submissions to the project owner's inbox through FormSubmit, an external form service. It has been tested, and test nominations reached the inbox. Whether a message lands in the inbox or a spam folder depends on the receiving mail provider. Setup notes are in `docs/FORM-SUBMISSION-SETUP.md`.
- Progress is saved only in your browser's local storage. There are no accounts and no server.

## What is in the repository

- `index.html`: the page the app starts from.
- `src/`: the JavaScript modules and stylesheets.
- `data/cases/`: the eight case records, with their sources.
- `assets/`: project visuals, logos, fonts, video and the vendored page-turn library (`assets/vendor/grabfold/`, MIT licence). Asset origins and third-party notices are in `assets/CREDITS.md` and `assets/logos/logo-provenance.md`.
- `docs/research/`: supplementary case research notes and source registers.
- `docs/kiro-log.md`: a dated record of how Kiro was used, what was checked and what is still open.
- `.kiro/`: the project's Kiro steering files and specs.
- `scripts/`: the local server, the case-data validators and two media tools.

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

The project code is released under the MIT licence (see `LICENSE`). Notices for included fonts, the page-turn library and case logos are in `assets/CREDITS.md` and `assets/logos/logo-provenance.md`.
