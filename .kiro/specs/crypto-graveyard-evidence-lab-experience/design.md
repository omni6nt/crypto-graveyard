# Design: Crypto Graveyard Evidence Lab

## Goal
Turn each grave investigation into one readable, case-specific learning loop. Visitors open a grave, read its ten-page casebook, connect claims to evidence, and receive the Coroner's completion note.

## Experience flow
1. Preserve the current gate and cemetery arrival. Gate film redesign is deferred to the final pre-launch pass.
2. The visitor opens the Mausoleum and sees the supplied eight-grave art. Grave hotspots follow the art's shared responsive coordinate plane. Hover/focus shows a temporary details plaque and amber outline; pointer leave, Escape, or selecting another area clears it. Click/tap opens the corresponding casebook directly.
3. The casebook is a physical book with hard front/back covers and ten sequential content pages: autopsy report/monochrome case crest, background, incident, causes, timeline, warning signs, aftermath, lessons, sources, end of record. Desktop uses a spread, mobile a single page. Click, drag, touch and accessible previous/next controls turn pages. Numbering reflects the active viewport mode.
4. The final page action opens one Evidence Lab for the same case. The Lab shows one batch of shuffled timeline and warning-sign scraps, with no source cards or source list. Desktop and tablet display all scraps together on a scattered, no-scroll board. A card opens into a full-screen parchment view with its complete text and a Select card action. Selecting a second card checks a curated cause-to-effect relationship. Correct links remain as red thread; a wrong link explains the direction or invites another try without losing correct links. Mobile uses one scrollable stack, with two columns only when the screen comfortably fits them. “Need a clue?” nudges after 90 seconds idle. The book keeps all research citations and hyperlinks.
5. Completion shows the supplied lantern Professor image with a parchment success message and one primary action: Back to Mausoleum. The graveyard control rail remains available.
6. Scene changes stop outgoing media/audio, then use the existing fog/dusk transition. The existing gate-closing loop remains functional.

## Evidence model
- Use only each case record's existing `timeline[]`, `warningSigns[]`, `sourceIds`, `sources[]`, and incident summary where it can be mapped without changing facts.
- Keep source URLs clickable in the casebook; do not repeat them in the Evidence Lab.
- Preserve distinctions between documented facts, court findings, official statements, reported claims, allegations, and analysis.
- Do not create facts or treat a source as support for a claim unless the record links them.
- Leave `examination[]` unused. Show claim types and keep allegations, findings, official statements, reported claims, and analysis distinct.

## State and routing
- Keep the selected case in the existing `cg.world` persistence model and add per-case Evidence Lab progress without losing existing `opened`, `completed`, sound, scare, or page progress.
- Book and Evidence Lab routes carry the same case id in the URL. Reopening the book restores its last page.
- Mark a case complete only after all required evidence links have been correctly made.
- The existing separate quiz is not part of the final path. Do not delete its source data or old scenes during this pass; make the Evidence Lab the active final assessment.

## Art and type
- Retain the user-supplied Mausoleum, book and Professor artwork already in `assets/`.
- No unlicensed brand-logo artwork is required: use the current typographic crests in antique ink/brass treatment, consistently across a case.
- Use bundled Jolly Lodger for headings, interface, and body copy. Text remains responsive, high contrast, and large enough to read on phones.
- Preserve Halloween mood while supporting the scare toggle, sound toggle, and operating-system reduced-motion preference. Corner wraiths use the supplied transparent cutout, arrive from corners in irregular small groups, grow toward center, then fade away.

## Boundaries
- Vanilla HTML, CSS, and JavaScript only. No added runtime or build dependency.
- Preserve research records, citations, media, duplicate Celsius JSON, and backup folders. Do not redesign opening/closing media, deploy, commit, or push.

## Acceptance checks
- Every one of the eight graves opens its own book and carries its id through to its Evidence Lab.
- All ten pages render and turn on desktop and mobile; sources open as links; layout remains readable at 360, 390, 768, and 1280 CSS pixels.
- Correct, incorrect, retry, touch-selection, and completion paths work for all eight cases.
- Each case shows 6 to 8 sourced clue cards and every source card. Card positions stay stable during a play attempt and change on a later entry.
- Torn-paper styling, progressive 90-second clue nudges, mobile clue/source switching, and the red-thread movement remain readable and operable with reduced motion enabled.
- Hover details clear on leave/Escape; keyboard focus remains visible; media stops on scene changes; sound/scare toggles and reduced motion work.
- No page-level horizontal or vertical overflow at the target widths.
