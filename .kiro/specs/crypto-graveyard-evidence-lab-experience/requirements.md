# Requirements Document

> **Status note (2026-11-30):** `.kiro/specs/final-design-v2/` is now the visual authority for this project. Jolly Lodger is approved for all interface and book text. Where this document asks for a different typeface (for example Harry P headings or a separate serif body font) or a conflicting visual rule, final-design-v2 takes precedence. The requirements below are kept unchanged as a historical record.

> **Cleanup note (2026-12-02):** The later owner-approved repository cleanup supersedes this document's earlier instruction to retain `data/cases/celsius.json`. That inactive alternate copy has been removed; `data/cases/celsius-network.json` remains the canonical active Celsius record. Other historical requirements below are retained as implementation history.

## Current user-approved Evidence Room design (2026-11-24)

This section supersedes older source-matching and two-column criteria below wherever they conflict. The book remains the home for research citations and source hyperlinks. The Evidence Room shows one shuffled batch of cause-and-effect clue cards, with no source cards or source list. On desktop and tablet the clue scraps are scattered across a single no-scroll board. A click opens the whole clue in an accessible full-screen parchment dialog; selecting two clues checks their direction and relationship. Correct links remain as animated red thread. Incorrect links give a short useful retry hint and keep secured links. On mobile the clues form one scrollable list; widths that comfortably fit cards may use two columns. Cards keep Jolly Lodger, use larger responsive type, and return to Jolly Lodger for narrative text. The book-to-lab red thread must cross the visible screen edge. The clues continue to come verbatim from the case record; citations remain in the book.

The cause/effect pairs are curated per case in `src/js/world/archive.js`; they are not inferred from source order. Because these pairs are a learning model, not a claim that every underlying event has a single cause, relationship wording and feedback should remain careful and case-specific.

## Introduction

Crypto Graveyard is a static, vanilla HTML/CSS/JavaScript (ES modules) educational site with eight locked, source-cited crypto failure cases. This feature replaces the end-of-case exam with the Evidence Lab: one case-specific red-thread investigation in which the visitor links claim cards (taken from the case's existing timeline and warning signs) to the sources that support them. The feature also delivers the agreed Mausoleum, casebook, success scene, control, transition, accessibility and responsive changes.

No code is implemented by this document. It states what the finished experience must do. No new factual claims are introduced: all case content and citations are preserved.

### Scope Table

| Status | Item |
|---|---|
| CONFIRMED | Evidence Lab replaces the exam; storage v2 with migration; 10-page casebook with case logo page; book-to-same-case lab; supplied Mausoleum art with percentage-positioned hotspots; Professor lantern/parchment success scene with Back to Mausoleum; persistent scare, sound and exit controls; cinematic transitions with clean media stop; larger responsive readable text; case-addressed routes; validation script updates; steering and documentation amendments |
| PRESERVED | Halloween theme; eight locked cases and all active factual content and citations; vanilla ES modules, no build step, localStorage only; current opening gate, closing scene and exit loop (`opening-scene.mp4`, `prof-crawling.mp4`, `closing-scene.mp4`); `examination[]` data retained unused; supplied art and videos in `assets/` |
| DEFERRED | Opening/closing gate redesign (final pre-launch polish); Journal and About navigation (conflict 17); Thodex secondary-only sourcing resolution (conflict 18) |

## Glossary

- **Site**: The Crypto Graveyard static web application.
- **Case**: One of the eight locked failure investigations, defined by one JSON file in `data/cases/`.
- **Case_Data**: The sourced JSON for a Case, including `timeline[]`, `warningSigns[]`, `sources[]` and `examination[]`.
- **Claim_Card**: A draggable/selectable card in the Evidence Lab showing the verbatim text of one `timeline[]` or `warningSigns[]` entry, labelled with its `claimType`.
- **Source_Card**: A destination in the Evidence Lab representing one `sources[]` entry of the Case.
- **Red_Thread**: The visible connector drawn between a Claim_Card and a Source_Card when a link is made.
- **Link**: An attempted pairing of one Claim_Card with one Source_Card.
- **Correct_Link**: A Link whose Source_Card id is contained in the Claim_Card's `sourceIds`.
- **Wrong_Link**: A Link that is not a Correct_Link.
- **Evidence_Lab**: The per-case assessment view that replaces the exam.
- **Lab_Completion**: The state in which every Claim_Card in a Case has at least one persisted Correct_Link.
- **Casebook**: The 10-page book view of one Case.
- **Autopsy_Report**: The page sequence of the Casebook: case logo, background, incident, causes, timeline, warning signs, aftermath, lessons, sources, end of record.
- **Case_Crest**: The case identity mark shown on the first Casebook page: a licensed logo, or the text-crest fallback.
- **Text_Crest**: The consistent recoloured text mark used when no licensed logo is recorded.
- **Mausoleum**: The scene showing `assets/mausoleum-art.png` with one grave hotspot per Case.
- **Hotspot**: A percentage-positioned interactive area over the Mausoleum art for one Case.
- **Detail_Panel**: The hover/focus-only summary and highlight shown for a Hotspot.
- **Success_Scene**: The Professor lantern/parchment scene shown after Lab_Completion.
- **Progress_Store**: The localStorage module in `storage.js`.
- **Progress_State**: One of Unexamined, In Progress, Examined for a Case.
- **Persistent_Controls**: The scare, sound and exit controls available on every scene.
- **Scare_Control**: The single control that sets scare motion to on, reduced or off.
- **Gate_Loop**: The existing opening gate and exit sequence. The opening uses `opening-scene.mp4`, the intro stills (`professor-crawling-still.png`, `professor-lantern-closeup.png`, `cemetery-coroner-back-to-camera.png`) and `prof-crawling.mp4` where currently used. The exit loop uses `closing-scene.mp4`.
- **Validation_Scripts**: The Node scripts in `scripts/` that check data and behavior.
- **Router**: The hash-based scene router in `world.js`.
- **Credits_File**: `assets/CREDITS.md`.
- **Steering_Docs**: `.kiro/steering/product.md`, `tech.md`, `research.md`, plus `MVP_REQUIREMENTS.md`, `data/schema.md`, `CASE_RESEARCH_STANDARD.md` and `README.md`.

## Spec Conflicts Register

Owner approval column: "Yes" means the owner has approved the resolution in the brief. "Noted" means no resolution is made.

| # | Conflict and evidence | Resolution | Owner approval |
|---|---|---|---|
| 1 | Plan requires 6-8 exam items (CG-EXAM-001 in `MVP_REQUIREMENTS.md`, `tech.md`, `data/schema.md`, research standard). Code has a 5-question exam (`archive.js` `slice(0,5)`, `index.html` "Five questions"). Data holds 6 `examination[]` entries per case. | Evidence Lab replaces the exam. CG-EXAM-001 and docs are amended. `examination[]` is retained as unused data. The 6-8 count rule is dropped. | Yes |
| 2 | Plan defines Unexamined/In Progress/Examined (`MASTER_BLUEPRINT.md` section 12, CG-PROG-001). `storage.js` v1 (key `cg.world`) stores only `opened[]` and `completed[]`. | Storage v2 with versioned migration: completed becomes Examined, opened becomes In Progress. Examined is set only on Lab_Completion. Corrupt or unavailable storage is handled safely. Reset needs confirmation. Reopening or retry never erases Examined. | Yes |
| 3 | No per-case logo assets exist. Crests are text. The Mt. Gox crest is inconsistent (G vs bitcoin symbol). Conflicts with the no-unauthorized-logos rule. | A logo ships only with a licence or permission recorded in the Credits_File. Otherwise a consistent recoloured Text_Crest fallback is used. One crest map is shared by all views. | Yes |
| 4 | Router keeps `exam` and `case-closed` scenes and an Examination nav item (`world.js` `NAV_SECTION`, `index.html`). | Replace them with the Evidence Lab and Success_Scene. | Yes |
| 5 | An existing `evidence` flowchart scene (`#evidence-flow`) overlaps the Evidence Lab. | The Evidence Lab absorbs and replaces it. | Yes |
| 6 | `mausoleum.js` uses hover preview and a first-tap preview on touch. | Pointer devices: hover/focus-only details, cleared on leave or Escape, click opens the Casebook. Touch: one tap opens the Casebook. Keyboard focus shows details. | Yes |
| 7 | `data/cases/celsius.json` was an inactive alternate record, not listed in `index.json` or loaded by the Site. | Removed during the 2026-12-02 owner-approved cleanup. `celsius-network.json` remains the sole active Celsius record and is included in the remaining-case validator. | Yes |
| 8 | `casebook-backup/` and `Crypto-Graveyard-Casebook-Update/` are stale copies. | Not a source of truth. Left untouched. | Yes |
| 9 | The `application-foundation` spec forbids localStorage, extra modules and case links, and names Cinzel/Merriweather. | Superseded on these points by this spec. | Yes |
| 10 | Evidence Lab content could drift from sourced data. | Content comes only from sourced Case_Data. Wrong-link explanations come from case fields and fixed neutral templates, with no hindsight bias. | Yes |
| 11 | `tokens.css` maps all font roles to Jolly Lodger from Google Fonts, conflicting with the Harry P display font plus legible serif body (`README.md`, `visual.md`). | Harry P for headings and short labels. A legible serif for body text. | Yes |
| 12 | Scare control label mismatch: `index.html` "Scares off" vs `world.js` "Wraiths on". | One label and one state model. | Yes |
| 13 | The exit button has `aria-haspopup="dialog"` with no dialog, and is 38px tall in the Mausoleum. | Correct the semantics. Provide a 44x44 target. | Yes |
| 14 | Casebook pages omit identity, claim labels and warning-sign visibility. `.grabfold-page` can clip text. | Include them. No clipped text; use page-internal scroll or overflow handling. | Yes |
| 15 | `#book` carries no case id in the hash. | Case-addressed routes, for example `#book/ftx` and `#lab/ftx`. | Yes |
| 16 | `scripts/check-intro-freeze.mjs` already fails ("sequence: start marker not found"). Its baseline names `gate-opening.mp4`. | Noted. Repaired or realigned as part of preserving the Gate_Loop. | Yes |
| 17 | Journal and About are not in navigation. | Noted, not resolved. | Noted |
| 18 | Thodex has 4 sources, all secondary. | Noted, not resolved. Research gate. | Noted |

## Requirements

### Requirement 1: Evidence Lab Replaces the Exam

**User Story:** As a visitor, I want one investigation per case that checks what the evidence supports, so that I finish a case by reasoning from sources instead of answering a quiz.

#### Acceptance Criteria

1. THE Site SHALL provide exactly one Evidence_Lab for each of the eight Cases, and no Case SHALL have more than one Evidence_Lab.
2. WHEN the Evidence_Lab for a Case opens, THE Evidence_Lab SHALL display a case summary of 1 to 3 sentences and at most 400 characters, composed only of existing text from that Case's Case_Data.
3. WHEN the Evidence_Lab for a Case opens, THE Evidence_Lab SHALL display 6 to 8 Claim_Cards and one Source_Card for each `sources[]` entry of that Case, and SHALL let the visitor connect a Claim_Card to a Source_Card with a Red_Thread.
4. THE Router SHALL expose no scene with the id `exam` and no Examination navigation item.
5. THE Router SHALL expose no separate `evidence` flowchart scene, and no element with the id `evidence-flow` SHALL exist in the Site.
6. THE Site SHALL contain no "Five questions" text and no other text that states a count of exam questions.
7. IF a visitor opens a route for the removed `exam` scene or the removed `evidence` flowchart scene, THEN THE Router SHALL show the Mausoleum and SHALL NOT show an error page.

### Requirement 2: Evidence Lab Data Model

**User Story:** As a maintainer, I want the lab derived from existing sourced data, so that no unsourced claim can appear.

#### Acceptance Criteria

1. THE Evidence_Lab SHALL derive Claim_Cards only from `timeline[]` and `warningSigns[]` entries of the same Case_Data.
2. THE Evidence_Lab SHALL display each Claim_Card's text verbatim from its Case_Data entry, with no truncation, rewording or added text inside the quoted text.
3. THE Evidence_Lab SHALL display each Claim_Card's `claimType` label.
4. THE Evidence_Lab SHALL derive Source_Cards only from `sources[]` entries of the same Case_Data, with exactly one Source_Card per `sources[]` entry.
5. THE Evidence_Lab SHALL present between 6 and 8 Claim_Cards per Case.
6. WHEN a Case has 8 or fewer eligible entries, THE Evidence_Lab SHALL present every eligible entry as a Claim_Card. An eligible entry is a `timeline[]` or `warningSigns[]` entry that has non-empty text, a `claimType`, and 1 or 2 `sourceIds`, each present in `sources[]`.
7. WHEN a Case has more than 8 eligible entries, THE Evidence_Lab SHALL select exactly 8 Claim_Cards by alternating between the eligible `timeline[]` entries and the eligible `warningSigns[]` entries. The alternation starts with the first `timeline[]` entry and follows each array's source order. If one array is exhausted, the Evidence_Lab SHALL take the remaining picks from the other array in source order.
8. THE Evidence_Lab SHALL preserve each Claim_Card's date, type and verbatim text while allowing its visual position to be shuffled for each new visit.
9. THE Evidence_Lab SHALL select the same sourced Claim_Card set for a Case on every load. Visual card positions MAY vary between visits, but SHALL remain stable while the visitor completes one attempt.
10. IF a Case_Data file yields fewer than 6 eligible entries, THEN THE Validation_Scripts SHALL report an error naming the Case and the eligible count.
11. IF a `timeline[]` or `warningSigns[]` entry has no `sourceIds`, more than 2 `sourceIds`, or any `sourceIds` value absent from `sources[]`, THEN THE Validation_Scripts SHALL report an error naming the Case and the entry.
12. THE Validation_Scripts SHALL verify for all eight Cases that the selection rule in criteria 6 to 9 yields 6 to 8 Claim_Cards and that two consecutive derivations return identical results.
13. THE Site SHALL retain `examination[]` in Case_Data and leave `examination[]` unused by the Evidence_Lab.

### Requirement 3: Linking by Drag

**User Story:** As a desktop visitor, I want to drag a claim onto a source, so that I can draw a red thread naturally.

#### Acceptance Criteria

1. WHEN a pointer user drags a Claim_Card onto a Source_Card and releases the pointer while the pointer position is inside that Source_Card's bounds, THE Evidence_Lab SHALL evaluate that pair as a Link.
2. WHILE a drag is in progress and the pointer position is inside a Source_Card's bounds, THE Evidence_Lab SHALL display a highlight on that Source_Card and SHALL remove the highlight within 100 ms after the pointer leaves that Source_Card's bounds.
3. WHEN a drag is released outside the bounds of every Source_Card, THE Evidence_Lab SHALL create no Link, SHALL return the Claim_Card to its origin position within 300 ms, and SHALL leave all persisted Correct_Links unchanged.
4. WHEN a drag is cancelled by the user pressing Escape or by the browser cancelling the pointer interaction, THE Evidence_Lab SHALL create no Link, SHALL remove all Source_Card highlights, and SHALL return the Claim_Card to its origin position within 300 ms.
5. WHEN a drag is released on a Source_Card, THE Evidence_Lab SHALL display the Link result (Red_Thread for a Correct_Link, or the Wrong_Link explanation) within 300 ms of release.
6. WHEN a pointer press on a Claim_Card moves less than 5 CSS pixels before release, THE Evidence_Lab SHALL treat the interaction as a click and not as a drag.

### Requirement 4: Linking by Click or Tap

**User Story:** As a visitor without precise dragging, I want to select a claim then a source, so that I can link on mouse or touch screens.

#### Acceptance Criteria

1. WHEN a user clicks or taps a Claim_Card and no Claim_Card is selected, THE Evidence_Lab SHALL mark that Claim_Card as selected, display a visible selected indicator on it, and expose its selected state to assistive technology.
2. WHEN a user clicks or taps a different Claim_Card while a Claim_Card is selected, THE Evidence_Lab SHALL move the selection to the newly activated Claim_Card, so that exactly one Claim_Card is selected at a time.
3. WHEN a Claim_Card is selected and the user clicks or taps a Source_Card, THE Evidence_Lab SHALL evaluate that pair as a Link and clear the selection.
4. WHEN the user clicks or taps the selected Claim_Card again, THE Evidence_Lab SHALL clear the selection and create no Link.
5. WHEN the user presses Escape while a Claim_Card is selected, THE Evidence_Lab SHALL clear the selection and create no Link.
6. WHEN no Claim_Card is selected and the user clicks or taps a Source_Card, THE Evidence_Lab SHALL create no Link and SHALL leave all persisted Correct_Links unchanged.
7. THE Evidence_Lab SHALL allow every Link to be completed using only click or tap input, with no drag gesture and no multi-touch gesture required, on devices that do not support drag.

### Requirement 5: Keyboard Operation

**User Story:** As a keyboard user, I want to complete the lab without a pointer, so that the assessment is accessible.

#### Acceptance Criteria

1. THE Evidence_Lab SHALL make every Claim_Card and Source_Card reachable by Tab, in an order that lists all Claim_Cards in their displayed order followed by all Source_Cards in their displayed order.
2. WHEN a focused Claim_Card receives Enter or Space, THE Evidence_Lab SHALL mark that Claim_Card as selected, display a visible selected indicator on it, and expose its selected state to assistive technology.
3. WHEN a Claim_Card is selected and a focused Source_Card receives Enter or Space, THE Evidence_Lab SHALL evaluate that pair as a Link, clear the selection, and keep keyboard focus on that Source_Card.
4. WHEN a focused selected Claim_Card receives Enter or Space, THE Evidence_Lab SHALL clear the selection and create no Link.
5. WHEN the user presses Escape while a Claim_Card is selected, THE Evidence_Lab SHALL clear the selection, create no Link, and keep keyboard focus on its current element.
6. WHEN no Claim_Card is selected and a focused Source_Card receives Enter or Space, THE Evidence_Lab SHALL create no Link and SHALL announce in the `aria-live` region that a Claim_Card must be selected first.
7. THE Evidence_Lab SHALL display a visible focus indicator with a contrast ratio of at least 3:1 against adjacent colours on every focusable element.
8. WHEN a Link is evaluated, THE Evidence_Lab SHALL announce the result in an `aria-live` region within 500 ms, naming the Claim_Card and Source_Card and stating whether the Link is a Correct_Link or a Wrong_Link.

### Requirement 6: Correct-Link Retention

**User Story:** As a visitor, I want correct links to stay, so that retries never cost me progress.

#### Acceptance Criteria

1. WHEN a Correct_Link is made, THE Evidence_Lab SHALL draw a Red_Thread between the Claim_Card and the Source_Card within 200 ms and keep it displayed until the Evidence_Lab is closed or the Progress_Store is reset.
2. WHEN a Correct_Link is made, THE Progress_Store SHALL persist that Link, identified by the Case, Claim_Card and Source_Card, before the Evidence_Lab announces the result.
3. WHEN the Evidence_Lab is opened for a Case that has persisted Correct_Links, THE Evidence_Lab SHALL redraw a Red_Thread for each persisted Correct_Link of that Case, and SHALL draw none for other Cases.
4. WHEN the user repeats an already persisted Correct_Link, THE Progress_Store SHALL store no duplicate Link and SHALL leave the persisted Link count for the Case unchanged.
5. WHERE a Claim_Card lists two source ids, THE Evidence_Lab SHALL accept a Correct_Link to each of them and SHALL keep a Red_Thread and persisted Link for both.
6. IF the Progress_Store cannot persist a Correct_Link, THEN THE Evidence_Lab SHALL still draw the Red_Thread for the current session and SHALL show a message indicating the link is not saved.

### Requirement 7: Wrong-Link Explanation and Retry

**User Story:** As a visitor, I want to know why a link is wrong and try again, so that I learn without being penalized.

#### Acceptance Criteria

1. IF a Wrong_Link is made, THEN THE Evidence_Lab SHALL draw no persisted Red_Thread, SHALL persist no Link, and SHALL display an explanation of why the Source_Card does not support the Claim_Card, within 200 ms.
2. THE Evidence_Lab SHALL build each explanation only from Case_Data fields and fixed neutral templates.
3. THE Evidence_Lab SHALL omit hindsight framing, scores, failure counters and humiliating language from explanations.
4. IF a Wrong_Link is made, THEN THE Evidence_Lab SHALL keep every previously persisted Correct_Link and its Red_Thread unchanged.
5. IF a Wrong_Link is made, THEN THE Evidence_Lab SHALL return the Claim_Card to an unselected, unlinked-by-this-attempt state and accept the next Link immediately, with no limit on the number of attempts and no lockout or delay.
6. IF a Wrong_Link is made, THEN THE Evidence_Lab SHALL announce the explanation in the `aria-live` region.
7. WHEN the user makes a new Link or closes the explanation, THE Evidence_Lab SHALL remove the previous Wrong_Link explanation from view.

### Requirement 8: Completion

**User Story:** As a visitor, I want a clear finish, so that I know the investigation is done.

#### Acceptance Criteria

1. WHEN the persisted Correct_Link made last leaves every Claim_Card of the Case (6 to 8) with at least one persisted Correct_Link, THE Evidence_Lab SHALL declare Lab_Completion once per completing event.
2. WHEN Lab_Completion is declared, THE Progress_Store SHALL set the Case Progress_State to Examined before the Router changes scene.
3. WHEN Lab_Completion is declared, THE Router SHALL open the Success_Scene for the same Case within 2 seconds, using the case-addressed route for that Case.
4. WHILE any Claim_Card of the Case has no persisted Correct_Link, THE Evidence_Lab SHALL NOT declare Lab_Completion and SHALL NOT set the Case Progress_State to Examined.
5. WHILE the Evidence_Lab is open, THE Evidence_Lab SHALL display the count of Claim_Cards with at least one persisted Correct_Link out of the total Claim_Cards (for example "3 of 7"), and SHALL update it within 200 ms of each Correct_Link.
6. WHEN the Evidence_Lab is opened for a Case whose Progress_State is Examined, THE Evidence_Lab SHALL display all persisted Red_Threads, SHALL display the full count, and SHALL NOT change the Progress_State.
7. IF the Progress_Store cannot persist the Examined state, THEN THE Evidence_Lab SHALL still open the Success_Scene for the session and SHALL show a message indicating progress is not saved.

### Requirement 9: Progress Storage and Migration

**User Story:** As a returning visitor, I want my progress kept across versions, so that earlier work is not lost.

#### Acceptance Criteria

1. THE Progress_Store SHALL persist, using localStorage only, a schema version number of 2, the Progress_State of each of the eight Cases, and the persisted Correct_Links of each Case.
2. WHEN the Progress_Store loads v1 data from key `cg.world`, THE Progress_Store SHALL write v2 data in which each Case id in `completed[]` is Examined, each Case id in `opened[]` but not in `completed[]` is In Progress, and every other Case is Unexamined.
3. IF v1 data contains a Case id that does not match any of the eight Cases, THEN THE Progress_Store SHALL discard that id and migrate the remaining ids.
4. WHEN a Case is opened and its Progress_State is Unexamined, THE Progress_Store SHALL set it to In Progress.
5. WHEN a Case is reopened or its Evidence_Lab is retried, THE Progress_Store SHALL keep an Examined Progress_State unchanged.
6. IF the stored data cannot be parsed, or its version number or structure is not recognised, THEN THE Progress_Store SHALL start from an empty state in which all Cases are Unexamined, SHALL NOT throw an error, and SHALL NOT overwrite the stored data until the next progress change.
7. IF localStorage is unavailable or a write fails, THEN THE Progress_Store SHALL keep progress in memory for the current session and THE Site SHALL display a message within 1 second stating that progress will not be saved.
8. WHEN the user confirms a reset in a confirmation prompt, THE Progress_Store SHALL clear the Progress_State and Links of all Cases, so that all Cases are Unexamined.
9. IF the user declines or dismisses the reset confirmation prompt, THEN THE Progress_Store SHALL keep all progress unchanged.
10. THE Site SHALL display text stating that clearing browser data may erase progress on the screen that offers the reset control.

### Requirement 10: Validation Scripts

**User Story:** As a maintainer, I want automated checks for the new derivation, so that regressions are caught before launch.

#### Acceptance Criteria

1. WHEN the Validation_Scripts run, THE Validation_Scripts SHALL check the Requirement 2 derivation rules for each of the eight Cases and report every failing Case by name.
2. THE Validation_Scripts SHALL NOT require any number of `examination[]` items.
3. WHEN the Validation_Scripts run, THE Validation_Scripts SHALL run a storage migration test covering v1 data with opened and completed Cases, v1 data with empty lists, and corrupt data, and SHALL fail if any resulting Progress_State differs from the rules of Requirement 9.
4. WHEN the Validation_Scripts run, THE Validation_Scripts SHALL run a link test that fails if any Link is classified as a Correct_Link when the Source_Card id is not in the Claim_Card's `sourceIds`, or as a Wrong_Link when it is.
5. IF the intro-freeze check cannot find its start marker, or names a media file that does not exist in `assets/`, THEN THE Validation_Scripts SHALL exit with a non-zero status and print a message naming the marker or file.
6. WHEN the Validation_Scripts run against the preserved Gate_Loop files, THE Validation_Scripts SHALL exit with status zero for the intro-freeze check.
7. IF any Validation_Scripts check fails, THEN THE Validation_Scripts SHALL exit with a non-zero status and print the name of each failing check.

### Requirement 11: Ten-Page Casebook

**User Story:** As a reader, I want a complete autopsy report in a book, so that I can study a case page by page.

#### Acceptance Criteria

1. WHEN the Casebook opens for a Case, THE Casebook SHALL present exactly 10 pages in this order: case logo, background, incident, causes, timeline, warning signs, aftermath, lessons, sources, end of record.
2. THE Casebook SHALL show the Case name on every page and the `claimType` label beside each timeline entry and each warning sign entry.
3. THE Casebook SHALL show 100% of the `warningSigns[]` entries of the Case on the warning signs page.
4. THE Casebook SHALL render 100% of the Case_Data text assigned to each page without clipping at viewport widths of 360px, 768px and 1280px, and WHERE the text exceeds the page height, THE Casebook SHALL make that page's content scrollable inside the page.
5. THE Casebook SHALL preserve all existing factual content and citations, with no text added, removed or reworded in Case_Data.
6. WHEN the user activates the next control, presses the Right Arrow key, or swipes left, THE Casebook SHALL turn to the next page, and WHEN the user activates the previous control, presses the Left Arrow key, or swipes right, THE Casebook SHALL turn to the previous page.
7. IF the user requests the next page on page 10 or the previous page on page 1, THEN THE Casebook SHALL stay on the current page and disable the corresponding control.
8. WHEN the Casebook turns to a page, THE Router SHALL update the hash to a case-addressed route in the form `#book/<case-id>`, such as `#book/ftx`.
9. WHILE the Casebook is open, THE Casebook SHALL display the current page number out of 10.

### Requirement 12: Responsive Readable Text

**User Story:** As a reader on any device, I want large readable text, so that the book is comfortable to read.

#### Acceptance Criteria

1. THE Casebook SHALL render body text at a computed font size of at least 18 CSS pixels at every viewport width from 360px up to and including 1920px.
2. THE Site SHALL render headings and short labels of 40 characters or fewer in the Harry P font, and body text in a serif font stack that ends in a generic `serif` fallback.
3. THE Casebook SHALL scale the book width with the viewport so that no page text extends beyond the viewport edge and no horizontal page scroll appears at 360px, 768px and 1280px.
4. THE Site SHALL load fonts only from files in `assets/fonts/` or from system fonts, and SHALL load no font from an external host.
5. IF a font file in `assets/fonts/` fails to load, THEN THE Site SHALL render the text in the fallback font with the Casebook body text still at 18 CSS pixels or larger and no text hidden.
6. THE Site SHALL require no build step to load fonts.

### Requirement 13: Case Logo Page

**User Story:** As a reader, I want the first page to show the correct case mark, so that I know which case I am reading.

#### Acceptance Criteria

1. WHEN the Casebook shows page 1, THE Casebook SHALL display the Case_Crest of the open Case together with the Case name.
2. THE Site SHALL draw every Case_Crest from one crest map shared by the Casebook, Mausoleum and Evidence_Lab, with one entry for each of the eight Cases.
3. WHERE a logo for a Case has a licence or permission recorded in the Credits_File, THE Casebook SHALL display that logo recoloured to muted ink, antique brass and parchment tones.
4. IF no licence or permission for a Case logo is recorded in the Credits_File, THEN THE Casebook SHALL display the Text_Crest for that Case and SHALL NOT display the logo.
5. THE Site SHALL display the same Case_Crest for a given Case in the Casebook, Mausoleum and Evidence_Lab.
6. THE Site SHALL display one Mt. Gox crest with the same symbol in every view.
7. THE Casebook SHALL give each Case_Crest an accessible name that contains the Case name.

### Requirement 14: Book-to-Lab Navigation

**User Story:** As a reader, I want to go from a book straight to its own lab, so that I investigate the case I just read.

#### Acceptance Criteria

1. WHEN the user activates the Evidence Lab control in the Casebook of a Case, THE Router SHALL open the Evidence_Lab for that same Case.
2. WHEN the Evidence_Lab opens for a Case, THE Router SHALL set the hash to a case-addressed route in the form `#lab/<case-id>`, such as `#lab/ftx`.
3. WHILE the Casebook is open on any of its 10 pages, THE Casebook SHALL display the Evidence Lab control with a target of at least 44 by 44 CSS pixels.
4. WHEN the user activates the control in the Evidence_Lab that returns to the Casebook, THE Router SHALL open the Casebook of the same Case on page 1.
5. WHEN the Evidence_Lab opens for a Case, THE Evidence_Lab SHALL display that control, with a target of at least 44 by 44 CSS pixels.
6. IF a `#book/<id>` or `#lab/<id>` route names a case id that is not one of the eight Cases, THEN THE Router SHALL show the Mausoleum and SHALL NOT change any Progress_State.
7. WHEN the user opens the Evidence_Lab from a Casebook, THE Progress_Store SHALL keep every persisted Link and Progress_State of the Case unchanged.

### Requirement 15: Mausoleum Hotspots

**User Story:** As a visitor, I want to explore the supplied mausoleum art and open a case from its grave, so that the cemetery feels like one place.

#### Acceptance Criteria

1. THE Mausoleum SHALL display `assets/mausoleum-art.png` scaled to fit the viewport width while keeping the image's aspect ratio.
2. THE Mausoleum SHALL place exactly one Hotspot per Case (8 in total), positioned with percentage coordinates relative to the art so that each Hotspot stays within 1% of the image width of its grave at viewport widths from 360px to 1920px.
3. WHEN a pointer hovers a Hotspot, THE Mausoleum SHALL show the Detail_Panel and highlight for that Case within 100 ms, and the Detail_Panel SHALL contain the Case name, the Case's Progress_State and a one-sentence summary taken from Case_Data.
4. WHEN the pointer leaves a Hotspot, THE Mausoleum SHALL clear the Detail_Panel and highlight within 100 ms.
5. WHEN the user presses Escape while a Detail_Panel is shown, THE Mausoleum SHALL clear the Detail_Panel and highlight and keep keyboard focus on the current element.
6. WHEN a Hotspot receives keyboard focus, THE Mausoleum SHALL show the Detail_Panel and highlight for that Case, and WHEN the Hotspot loses focus, THE Mausoleum SHALL clear them.
7. WHEN a user clicks a Hotspot, THE Router SHALL open that Case's Casebook at the case-addressed route (for example `#book/ftx`).
8. WHEN a touch user taps a Hotspot once, THE Router SHALL open that Case's Casebook without first showing a preview.
9. WHEN a Hotspot is activated with Enter or Space, THE Router SHALL open that Case's Casebook.
10. THE Mausoleum SHALL show each Case's Progress_State (Unexamined, In Progress or Examined) as visible text or a labelled mark on or beside its Hotspot, and SHALL expose the same state in the Hotspot's accessible name.
11. WHILE no Hotspot is hovered or focused, THE Mausoleum SHALL show no Detail_Panel and no highlight.
12. IF `assets/mausoleum-art.png` fails to load, THEN THE Mausoleum SHALL display a text list of the 8 Cases, each with its Progress_State and a link that opens that Case's Casebook.

### Requirement 16: Success Scene

**User Story:** As a visitor who finishes a lab, I want a rewarding closing moment, so that completion feels earned.

#### Acceptance Criteria

1. WHEN the Success_Scene opens for a Case, THE Success_Scene SHALL show the Professor holding a lantern and a parchment that displays the Case name and the linked claim count in the form "N of N claims linked", where both numbers equal the Case's total Claim_Card count.
2. THE Success_Scene SHALL build all parchment text only from Case_Data and fixed neutral templates, with no hindsight framing, score or failure counter.
3. THE Success_Scene SHALL provide a Back to Mausoleum control with a minimum 44 by 44 CSS pixel target.
4. WHEN the user activates Back to Mausoleum, THE Router SHALL open the Mausoleum.
5. WHERE the Scare_Control is set to reduced or off, or `prefers-reduced-motion: reduce` is set, THE Success_Scene SHALL show a static composition with no animated scare effects, jump-scare images or sudden audio.
6. WHILE the Success_Scene is open, THE Site SHALL keep the Mausoleum route and the Persistent_Controls reachable and operable.
7. IF the Success_Scene is opened for a Case whose Progress_State is not Examined, THEN THE Router SHALL open the Evidence_Lab for that Case instead.
8. IF the Professor or parchment art fails to load, THEN THE Success_Scene SHALL show the Case name, the claim count text and the Back to Mausoleum control on a plain parchment-toned background.

### Requirement 17: Persistent Controls

**User Story:** As a visitor, I want scare, sound and exit controls always reachable, so that I control my experience.

#### Acceptance Criteria

1. THE Site SHALL display the Persistent_Controls (Scare_Control, sound control and exit control) on every scene.
2. WHILE the Gate_Loop video is playing, THE Site SHALL keep the exit control displayed and MAY hide the scare and sound controls.
3. THE Scare_Control SHALL use one label set and one state model with exactly three states (on, reduced, off) across `index.html` and `world.js`.
4. WHEN the user activates the Scare_Control, THE Site SHALL advance to the next state in the order on, reduced, off, then on, and SHALL update the visible label and the `aria-pressed` or equivalent state in the same interaction.
5. WHEN the user activates the sound control, THE Site SHALL toggle sound between on and off and SHALL update its visible label and `aria-pressed` state in the same interaction.
6. WHEN the user changes the sound or scare setting, THE Progress_Store SHALL persist the new setting, and WHEN the Site next loads, THE Site SHALL restore the persisted settings.
7. IF no persisted scare setting exists and `prefers-reduced-motion: reduce` is set, THEN THE Site SHALL start with the Scare_Control in the reduced state.
8. THE exit control SHALL have a minimum 44 by 44 CSS pixel target in every scene, including the Mausoleum.
9. THE exit control SHALL expose no `aria-haspopup="dialog"` attribute unless a dialog exists.
10. IF localStorage is unavailable, THEN THE Site SHALL keep the sound and scare settings in memory for the session.

### Requirement 18: Transitions and Media Cleanup

**User Story:** As a visitor, I want smooth transitions without lingering sound, so that scenes feel cinematic and clean.

#### Acceptance Criteria

1. WHEN the Router changes scene, THE Site SHALL play one transition lasting between 400 ms and 1200 ms and complete it before the new scene accepts input.
2. WHEN the Router leaves a scene, THE Site SHALL pause every audio and video element belonging to that scene, reset its playback position to 0, and release its source, within 200 ms of the scene change starting.
3. WHEN the user activates exit, THE Site SHALL stop all audio and video except the `closing-scene.mp4` exit film, and SHALL stop that film and all audio when the exit sequence ends and the Site returns to the gate.
4. WHERE reduced motion is active, THE Site SHALL replace transitions with an instant change or a cross-fade of 150 ms or less.
5. IF a media file fails to load or does not start within 5 seconds, THEN THE Site SHALL continue to the next scene within 1 second, keep navigation responsive, and show no error dialog.
6. WHEN the user navigates while a transition is playing, THE Site SHALL end the current transition and start the transition for the newest route, so that only one scene is shown and no media from an abandoned scene keeps playing.

### Requirement 19: Theme and Scare Reduction

**User Story:** As a visitor sensitive to scares, I want the Halloween mood without startling effects, so that I can use the site comfortably.

#### Acceptance Criteria

1. THE Site SHALL keep the Halloween visual theme, defined as the existing dark palette, Harry P headings, and the cemetery, Professor and wraith artwork supplied in `assets/`.
2. WHERE the Scare_Control is set to reduced or off, THE Site SHALL suppress the jump-scare image (`ghost-jumpscare.png`), sudden audio, and corner-wraith motion.
3. WHERE the Scare_Control is set to off, THE Site SHALL also suppress all animated scare effects, and SHALL keep the static theme artwork visible.
4. WHEN the Scare_Control state changes, THE Site SHALL apply the new state to the current scene within 200 ms and without a page reload.
5. WHERE `prefers-reduced-motion: reduce` is set and no scare setting has been saved, THE Site SHALL start with the Scare_Control at reduced.
6. WHERE the user has saved a scare setting, THE Site SHALL apply the saved setting in preference to the `prefers-reduced-motion` default.
7. THE Site SHALL use supplied art and videos from `assets/` for all scenes.

### Requirement 20: Asset Credits

**User Story:** As the owner, I want every asset's provenance recorded, so that licence obligations are met.

#### Acceptance Criteria

1. THE Credits_File SHALL list every file used by the Site in `assets/`, including fonts and videos, with its source and one licence status: licensed, permission recorded, or original.
2. THE Credits_File SHALL list any case logo with its licence or permission evidence.
3. IF an asset used by the Site has no Credits_File entry, or an entry lacks a source or licence status, THEN THE Validation_Scripts SHALL fail and report each such asset by file name.
4. IF a Credits_File entry names a file that does not exist in `assets/`, THEN THE Validation_Scripts SHALL fail and report that entry.
5. WHERE a font licence file is supplied with the font, THE Credits_File SHALL reference that licence file.

### Requirement 21: Accessibility

**User Story:** As a visitor with accessibility needs, I want the experience to meet baseline accessibility standards, so that I can use it fully.

#### Acceptance Criteria

1. THE Site SHALL provide a text contrast ratio of at least 4.5:1 for body text (under 24 CSS pixels, or under 18.66 CSS pixels if bold) and at least 3:1 for larger text, interactive boundaries and focus indicators.
2. THE Site SHALL show a visible focus indicator on every interactive element, with an outline of at least 2 CSS pixels.
3. THE Site SHALL provide a target of at least 44 by 44 CSS pixels for every interactive control.
4. WHEN an Evidence_Lab Link is evaluated, a scene opens, or a Detail_Panel appears, THE Site SHALL announce the result, scene name or Detail_Panel text in an `aria-live` region within 500 ms.
5. WHERE `prefers-reduced-motion: reduce` is set, THE Site SHALL disable all non-essential animation, defined as any motion that is not needed to understand content or state, and SHALL keep transitions within the limit in Requirement 18.
6. THE Site SHALL provide a non-empty accessible name for every Hotspot, Claim_Card, Source_Card and control.
7. WHEN a scene opens, THE Router SHALL move keyboard focus to that scene's heading or, if it has none, its first interactive control, within 500 ms.
8. WHILE a Claim_Card is selected, THE Site SHALL expose the selected state to assistive technology through `aria-pressed` or an equivalent attribute.

### Requirement 22: Responsive Layout

**User Story:** As a visitor on any device, I want the layout to fit, so that I can use every scene.

#### Acceptance Criteria

1. WHEN any scene is rendered at a viewport width of 360px, 768px or 1280px, THE Site SHALL render that scene with a document scroll width no greater than the viewport width, so no horizontal page scroll appears.
2. WHILE the viewport width is below 768px, THE Evidence_Lab SHALL show one single-column card list at a time with controls to switch between timeline clues and sources; no card SHALL be narrower than 280px or clip text. Selecting a clue SHALL open the source list automatically.
3. WHILE the viewport width is 768px or more, THE Evidence_Lab SHALL show Claim_Cards and Source_Cards side by side in two columns.
4. WHILE the Evidence_Lab is open, THE Evidence_Lab SHALL keep every persisted Correct_Link visible, as a Red_Thread when both cards are visible or as a link indicator on both cards when the narrow-screen lists are switched.
5. WHEN the viewport is resized or the device is rotated, THE Evidence_Lab SHALL redraw every Red_Thread within 200 ms so that each endpoint stays within 4 CSS pixels of its card edge.
6. WHEN the viewport is resized, THE Mausoleum SHALL keep each Hotspot centre within 1% of its original percentage position over `assets/mausoleum-art.png`.
7. IF the viewport width is below 360px, THEN THE Site SHALL keep all scene text readable by scrolling vertically only, with no horizontal page scroll.

### Requirement 26: Case-board Presentation

**User Story:** As an investigator, I want one aged timeline board that feels part of the Graveyard, so that the final case activity is clear and inviting.

#### Acceptance Criteria

1. THE Evidence_Lab SHALL present one case summary, 6 to 8 timeline or warning-sign Claim_Cards, and one Source_Card per source record in the selected Case.
2. THE Evidence_Lab SHALL render each card as aged, rough-edged paper with legible body text and visible claim type or source metadata.
3. WHILE a visitor is completing a case, THE Claim_Cards and Source_Cards SHALL keep their shuffled positions so their Red_Threads remain attached to the same records.
4. WHEN the Evidence_Lab is entered again for a case, THE Site MAY shuffle the visual positions of the cards without changing their content, source mapping, or saved progress.
5. THE Evidence_Lab SHALL use only the supplied case-board artwork and existing case data; it SHALL add no case fact or source.

### Requirement 27: Stuck-state Clues

**User Story:** As a visitor who pauses during the investigation, I want a useful nudge so that I can continue without being given the answer immediately.

#### Acceptance Criteria

1. WHEN there has been no pointer, keyboard, or touch activity in the Evidence_Lab for 90 seconds, THE Site SHALL animate the “Need a clue?” control to make it noticeable.
2. WHEN the visitor activates the clue control, THE Site SHALL show one context-specific hint for the selected or next unsolved Claim_Card.
3. WHEN the clue control is activated again after a later idle interval, THE Site SHALL provide a progressively more specific hint for the current stuck Claim_Card.
4. THE clue control SHALL not create or persist a Link, reveal completion, or change case progress.
5. WHERE the sound control is off, THE clue control SHALL play no sound; WHERE reduced motion is active, its attention animation SHALL be suppressed.

### Requirement 23: Technical Stack

**User Story:** As a maintainer, I want the stack kept simple, so that the site stays easy to host and maintain.

#### Acceptance Criteria

1. THE Site SHALL use only vanilla HTML, CSS and JavaScript ES modules.
2. THE Site SHALL run from static files with no build step, no bundler and no package installed at runtime.
3. THE Site SHALL store user data only in localStorage.
4. THE Site SHALL ship exactly eight active Case_Data files, which are the files referenced by `data/cases/index.json`, excluding `index.json` itself.
5. THE Site SHALL preserve the case records listed in `data/cases/index.json` and SHALL NOT delete or rename an active case record.
6. THE Site SHALL load and validate the active records listed in `data/cases/index.json`. Inactive unindexed duplicate records are not required for runtime or validation.
7. THE Site SHALL preserve the text of all Case_Data factual content and citations and add no new factual claims, new sources or new Cases.
8. THE Site SHALL leave every file in `casebook-backup/` and `Crypto-Graveyard-Casebook-Update/` unmodified.

### Requirement 24: Documentation Amendments

**User Story:** As a maintainer, I want steering and docs to match the product, so that future work follows the Evidence Lab design.

#### Acceptance Criteria

1. THE Steering_Docs SHALL state in each of `product.md`, `tech.md`, `MVP_REQUIREMENTS.md`, `data/schema.md`, `CASE_RESEARCH_STANDARD.md` and `README.md` that the Evidence_Lab is the final case assessment and that no exam exists.
2. THE Steering_Docs SHALL contain no text requiring 6 to 8 exam items, and `MVP_REQUIREMENTS.md` SHALL amend CG-EXAM-001 to describe the Evidence_Lab, including the 6 to 8 Claim_Card range of Requirement 2.
3. THE Steering_Docs SHALL state in `data/schema.md` that `examination[]` is retained, unused data.
4. THE Steering_Docs SHALL describe the three Progress_States, the v1-to-v2 migration, the Examined rule and the reset rules of Requirement 9.
5. THE Steering_Docs SHALL record that this spec supersedes the `application-foundation` spec on localStorage, extra modules, case links and fonts.
6. THE Steering_Docs SHALL describe the Gate_Loop as preserved and its redesign as deferred.
7. IF any Steering_Docs file still contains text that contradicts the Evidence_Lab design, THEN THE Validation_Scripts SHALL report the file name and the contradicting line.

### Requirement 25: Preserve Gate and Exit Loop

**User Story:** As the owner, I want the working gate and exit loop untouched, so that the deferred redesign starts from a stable base.

#### Acceptance Criteria

1. THE Site SHALL keep the current opening behavior using `opening-scene.mp4`, the intro stills (`professor-crawling-still.png`, `professor-lantern-closeup.png`, `cemetery-coroner-back-to-camera.png`) and `prof-crawling.mp4` where currently used.
2. THE Site SHALL keep the current exit loop using `closing-scene.mp4`.
3. THE Site SHALL leave the Gate_Loop visuals, timing and media files unchanged in content and file name.
4. WHEN the intro-freeze check is repaired, THE Validation_Scripts SHALL align its baseline to the media files the Gate_Loop uses, replacing the stale `gate-opening.mp4` reference.
5. WHEN the Validation_Scripts run against the unchanged Gate_Loop files, THE Validation_Scripts SHALL pass the intro-freeze check with zero errors.
6. IF a Gate_Loop media file is missing or renamed, THEN THE Validation_Scripts SHALL fail with a message naming that file.

## Non-Goals

- No gate redesign (deferred below).
- No new cases, no new factual claims, no new sources.
- No server, accounts, analytics, database, build step or framework.
- No scoring, leaderboards or failure counters.
- No use of `examination[]` content in the Evidence Lab.
- No edits to `casebook-backup/` or `Crypto-Graveyard-Casebook-Update/`.
- No resolution of Journal/About navigation (conflict 17) or Thodex sourcing (conflict 18).
- No implementation code in this document.

## Deferred: Opening/Closing Gate Redesign (final pre-launch polish)

The redesign of the opening gate and closing scene is deferred to final pre-launch polish. Until then, the current working gate and exit loop are preserved as stated in Requirement 25 and the scope table. This spec only requires that the Gate_Loop keep working and that its validation script be repaired or realigned (conflict 16).

## Assumptions

- Each `timeline[]` and `warningSigns[]` entry carries 1 or 2 `sourceIds`, and each Case has 4 to 9 `sources[]`, as stated in the brief; Requirement 2 validation will confirm this.
- Lab_Completion requires at least one Correct_Link per Claim_Card (chosen over requiring every listed source id, to avoid forcing exhaustive linking); extra correct links are allowed and persisted.
- When a Case has more than 8 eligible entries, the Evidence_Lab selects 8 by a deterministic alternating rule (Requirement 2), starting with the first `timeline[]` entry.
- The v1 storage key `cg.world` is migrated in place to a versioned v2 structure.
- No Case logo has a recorded licence today, so Text_Crests are the expected shipping state.
- The former `data/cases/celsius.json` alternate record was removed by owner approval on 2026-12-02; `celsius-network.json` is the canonical active record.
- Scare states are on, reduced and off, cycling in that order; the final labels are decided in design but must be one set.
- Touch width breakpoints used for testing are 360px, 768px and 1280px.
