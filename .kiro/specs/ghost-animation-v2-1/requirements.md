# Requirements Document: Ghost Animation V2.1

## Introduction

Replace the old corner-wraith encounter engine with the owner-approved Ghost Animation V2.1 behavior. Source: `Ghost-Animation-Chat-V2.1.zip` (README, `ghost.js`, `ghost.css`, three transparent ghost images only). The ZIP's demo page, backgrounds and audio are excluded.

## Glossary

- **Ghost_Engine**: the new module `src/js/world/ghost-encounters.js`.
- **Ghost_Scenes**: the live Cemetery Grounds scene (`grounds`) and the Mausoleum (`mausoleum`).
- **Scares_Toggle**: the existing `#apparition-control` button and its stored `apparition` setting.
- **Ghost_Layer**: the existing `#wraith-flight-layer` element.
- **Encounter**: one run of one behavior.

## Requirements

### 1. Scope
1. THE Ghost_Engine SHALL show encounters only while `grounds` or `mausoleum` is the active scene.
2. THE Ghost_Engine SHALL show no encounter in the opening cinematic (`cemetery`), `book`, `evidence`, `theatre`, `case-closed`, `departure`, `journal`, `about` or any other scene.
3. THE implementation SHALL replace only the old ghost engine, and SHALL leave backgrounds, cases, book, evidence, navigation, settings and architecture unchanged.
4. THE implementation SHALL add no controls, panels, status text, settings, dependencies or demo backgrounds.

### 2. Toggle
1. THE Scares_Toggle SHALL be the only switch for encounters.
2. WHEN the Scares_Toggle is turned off, THE Ghost_Engine SHALL remove any encounter and cancel any pending timer immediately.

### 3. Timing
1. THE Ghost_Engine SHALL wait a random 25–60 seconds before each encounter.
2. THE Ghost_Engine SHALL run at most one encounter and hold at most one pending timer at a time.
3. THE Ghost_Engine SHALL NOT start an encounter while the router is navigating; it SHALL reschedule instead.

### 4. Behaviors
1. **Wanderer**: one ghost crosses the scene.
2. **Apparition**: one ghost advances continuously toward the viewer and dissolves before reaching them (opacity begins falling at 65% of the encounter and reaches zero at 94%).
3. **Watcher**: one ghost lingers at the edge of the frame.
4. **Procession**: 3–5 ghosts, each with its own direction, speed, start time, lane and bob.
5. THE Ghost_Engine SHALL choose the behavior at random, and SHALL choose each ghost's image at random from the three supplied images.

### 5. Presentation
1. Encounters SHALL render in one non-interactive (`pointer-events: none`, `aria-hidden="true"`) overlay below the control rail.
2. Encounters SHALL cause no layout shift and no scrolling.

### 6. Lifecycle and cleanup
1. THE Ghost_Engine SHALL remove encounter elements, animation frames and timers on scene exit, Scares off, hidden tab and reduced motion.
2. WHILE `prefers-reduced-motion: reduce` is set, THE Ghost_Engine SHALL show no encounters.
3. Repeated scene changes or toggling SHALL NOT create duplicate schedules.

### 7. Audio
1. Encounters SHALL be silent.
2. THE implementation SHALL NOT copy, invoke, synthesize or integrate any audio from the ZIP.
3. THE implementation SHALL remove the old ghost-specific sound trigger, and SHALL leave shared site audio unchanged.

### 8. Documentation
1. THE `docs/kiro-log.md` entry SHALL list the actual changed files and the checks actually run, and SHALL state what remains unverified.
2. THE `assets/CREDITS.md` entry for the images SHALL NOT claim a provenance or license that is not confirmed.

## Owner-approved follow-up — behavior visibility and first appearance (2026-11-27)

This follow-up supersedes the initial implementation timing and behavior-selection details above where they conflict:

- Entering Grounds or Mausoleum starts the first encounter as soon as at least one approved image has loaded and the router is idle. No 10–18 second wait applies to that first encounter.
- Ghost art preloads during early app setup so it is ready by the time Grounds is entered; loading it does not render encounters in the intro.
- Later encounters keep the 10–18 second delay and the approved short duration ranges.
- The four behavior types are delivered from a shuffled cycle. Every four encounters include one Wanderer, one Apparition, one Watcher, and one Procession, with randomized order and no same-type repeat at the cycle boundary.
- Wanderer, Apparition, and Watcher remain one-ghost behaviors. Procession uses two to four ghosts. The selected behavior must never be silently replaced based on a random group-size roll.
- Encounters remain silent, limited to Grounds and Mausoleum, and do not add a control or setting.

## Scene-scope correction — 2026-11-28
The Ghost_Scenes are now the cemetery arrival scene (`cemetery`, after the intro reaches `cemetery-arrival`) and the Mausoleum (`mausoleum`). Wherever this spec says Grounds or `grounds`, read the cemetery arrival scene. Ghosts SHALL NOT appear during the gate video, crawling or Coroner intro stages.
