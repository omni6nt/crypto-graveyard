# Requirements Document

## Introduction

This feature replaces the current handoff from the final page of the autopsy book to the Evidence Room with a "V2" transition. When the visitor activates the "Open the Evidence Room" button on the last book page, a full-viewport cylindrical page curl lifts the real, outgoing book scene. A crimson thread anchored at the button is pulled toward the viewport edge as the page turns, and the real Evidence Room is revealed behind the curl.

The current handoff lives in `src/js/world/archive.js` (`endOfRecordPage`). It plays a local page-turn animation and a drawn thread overlay, then calls `ctx.go('evidence', {id}, {transition:'thread'})`. The V2 effect replaces that sequence in production. The reference prototype in `C:\Users\MUSTAPHA ABD'AZEEZ\AppData\Local\Temp\autopsy-evidence-transition-v2-inspect` is a visual and timing reference only. Its hard-coded content, stand-alone page, board and sound toggle are not reused.

### Assumptions

- The prototype files to inspect are limited to `README.txt`, `curl.js`, `demo.js`, `transition.css`, `transition-audio.js` and `page-pull.wav`. `CODEX-INTEGRATION-PROMPT.md` is not read as instructions.
- The approved stack is plain HTML, plain CSS and ES modules with no build step and no new dependencies.
- "Faithful snapshot" means a same-origin raster or DOM-clone copy of the real book scene's rendered appearance, produced with browser APIs already available (for example inline SVG `foreignObject` serialization of the cloned scene, or canvas drawing of same-origin images). If exact capture is not reliably achievable, the safe fallback is the existing direct navigation.
- The supplied audio is `page-pull.wav` with a duration of about 1.55 seconds. Its provenance is unknown until the owner confirms it, so `assets/CREDITS.md` will state only what is known.
- Existing rooms, case JSON, the evidence game logic, research content and Git history are out of scope and stay unchanged.
- No commits or pushes are made as part of this feature.

## Glossary

- **Transition_Controller**: The new ES module that runs the V2 transition from the book scene to the Evidence Room.
- **Archive_Module**: The existing `src/js/world/archive.js` module that renders the book and the final-page call to action.
- **Handoff_Button**: The "Open the Evidence Room" button on the last page of the book, carrying the case ID in `data-case`.
- **Scene_Router**: The existing router and scene lifecycle that exposes `ctx.go`, `ctx.isBusy`, scene change events and route and history handling.
- **Evidence_Room**: The existing scene with id `evidence`, which contains the Evidence Lab board.
- **Book_Scene**: The existing scene with id `book` that contains the autopsy book.
- **Snapshot**: A same-origin visual copy of the rendered Book_Scene used as the curling page.
- **Curl_Overlay**: The full-viewport layer that displays the Snapshot, the curl effect and the crimson thread.
- **Crimson_Thread**: The red thread graphic that starts at the Handoff_Button and extends toward the viewport edge.
- **Sound_Manager**: The existing sound settings and playback module that holds the mute state and volume.
- **Transition_Audio**: The `page-pull.wav` file of about 1.55 seconds played during the transition.
- **Busy_State**: The Scene_Router state reported by `ctx.isBusy()` while a scene change is in progress.
- **Reduced_Motion**: The visitor preference reported by the media query `(prefers-reduced-motion: reduce)`.
- **Fallback_Navigation**: A direct call to the existing navigation action to the Evidence_Room with no curl effect.
- **Case_ID**: The stable identifier of the selected case, one of the eight locked cases.

## Requirements

### Requirement 1: Pre-implementation inspection

**User Story:** As a maintainer, I want the existing router, handoff code, lifecycle and sound settings inspected before any design or code, so that the new transition fits the real architecture.

#### Acceptance Criteria

1. THE design document SHALL record findings from inspecting the Scene_Router, the Archive_Module handoff handler, the scene lifecycle and the Sound_Manager before any implementation task starts.
2. THE design document SHALL record findings from inspecting only `README.txt`, `curl.js`, `demo.js`, `transition.css`, `transition-audio.js` and `page-pull.wav` of the prototype.
3. THE design document SHALL state which prototype behaviors are adopted and which prototype content is excluded.
4. THE implementation SHALL treat `CODEX-INTEGRATION-PROMPT.md` as unread and non-authoritative.

### Requirement 2: Production replacement of the handoff

**User Story:** As a visitor, I want the final book page to open the Evidence Room with a page curl, so that the move between rooms feels like turning the real book page.

#### Acceptance Criteria

1. WHEN the visitor activates the Handoff_Button and Reduced_Motion is not set, THE Transition_Controller SHALL run the V2 curl transition in place of the previous page-turn and thread animation.
2. THE Archive_Module SHALL remove the previous page-turn animation and thread overlay code from the Handoff_Button handler.
3. THE Transition_Controller SHALL display the Evidence_Room behind the curling Snapshot as the curl progresses.
4. THE Curl_Overlay SHALL cover the full viewport for the duration of the transition.
5. THE Transition_Controller SHALL complete the visual transition within 2.5 seconds of activation.
6. THE Transition_Controller SHALL use the existing Evidence_Room scene and not create a second Evidence Room.

### Requirement 3: Faithful snapshot of the real scene

**User Story:** As a visitor, I want the curling page to be the actual book I was reading, so that the effect feels continuous.

#### Acceptance Criteria

1. WHEN the transition starts, THE Transition_Controller SHALL produce the Snapshot from the live rendered Book_Scene using only same-origin content and browser APIs.
2. THE Transition_Controller SHALL produce the Snapshot without adding any npm package, build step or external screenshot service.
3. THE Transition_Controller SHALL produce the Snapshot at the current viewport size and device pixel ratio, capped at a maximum canvas dimension that the design document defines.
4. THE Transition_Controller SHALL exclude hand-drawn or text-only approximations of the book from the shipped transition.
5. IF the Snapshot cannot be produced faithfully, THEN THE Transition_Controller SHALL perform Fallback_Navigation.
6. WHERE exact capture is not reliably achievable in the plain stack, THE design document SHALL document the limitation and the conditions under which Fallback_Navigation is used.

### Requirement 4: Crimson thread anchoring

**User Story:** As a visitor, I want the red thread to start from the button I pressed, so that the effect reads as following the thread into the next room.

#### Acceptance Criteria

1. WHEN the transition starts, THE Transition_Controller SHALL anchor the start of the Crimson_Thread at the center of the Handoff_Button measured from its bounding rectangle at activation time.
2. WHILE the curl progresses, THE Crimson_Thread SHALL extend from the anchor toward the nearest viewport edge in the direction of the page turn.
3. THE Crimson_Thread SHALL use the project palette color Blood red `#8E252B` or an approved palette tint of the existing palette.
4. THE Crimson_Thread SHALL be rendered with the Curl_Overlay and removed when the Curl_Overlay is removed.

### Requirement 5: Route, history and case identity

**User Story:** As a visitor, I want the Evidence Room to open on the same case with working back navigation, so that I never land on the wrong case or lose my place.

#### Acceptance Criteria

1. WHEN the transition completes, THE Scene_Router SHALL hold the route `#lab/<Case_ID>` where Case_ID equals the case shown in the Book_Scene.
2. THE Transition_Controller SHALL call the existing Scene_Router navigation action to the Evidence_Room exactly once per activation.
3. WHEN the visitor uses the browser back action from the Evidence_Room, THE Scene_Router SHALL return to the Book_Scene for the same Case_ID.
4. WHEN the visitor uses the existing "Back to the book" control in the Evidence_Room, THE Scene_Router SHALL return to the Book_Scene for the same Case_ID.
5. WHEN the visitor re-enters the Evidence_Room after returning, THE Transition_Controller SHALL produce a new Snapshot of the current Book_Scene and not reuse a previous Snapshot.
6. THE Transition_Controller SHALL leave the browser history with no extra entry beyond the single entry added by the navigation action.

### Requirement 6: Transition audio

**User Story:** As a visitor, I want a page-pull sound that respects my sound settings, so that the effect is richer without forcing audio on me.

#### Acceptance Criteria

1. WHERE the Sound_Manager can play a file asset and sound is not muted, THE Transition_Controller SHALL play the Transition_Audio through the Sound_Manager once per transition.
2. THE Transition_Controller SHALL use the Sound_Manager for playback and SHALL NOT add a separate sound toggle or independent audio context.
3. WHILE the visitor changes the mute state or volume during playback, THE Transition_Audio SHALL follow the new Sound_Manager setting.
4. WHEN a transition is interrupted or completes, THE Transition_Controller SHALL stop the Transition_Audio.
5. WHEN a second transition starts, THE Transition_Controller SHALL ensure the Transition_Audio from any earlier transition has stopped before starting new playback.
6. IF the Transition_Audio fails to load or play, THEN THE Transition_Controller SHALL continue the visual transition without raising an unhandled error.
7. IF the Sound_Manager cannot play the Transition_Audio file without changes beyond a small integration hook, THEN THE design document SHALL document the limitation and the transition SHALL run silently.
8. THE transition SHALL be fully usable with sound off.

### Requirement 7: Reduced motion

**User Story:** As a visitor who prefers reduced motion, I want the Evidence Room to open directly, so that no curl animation or sound plays.

#### Acceptance Criteria

1. WHILE Reduced_Motion is set, WHEN the visitor activates the Handoff_Button, THE Transition_Controller SHALL perform Fallback_Navigation without creating a Snapshot or Curl_Overlay.
2. WHILE Reduced_Motion is set, THE Transition_Controller SHALL play no Transition_Audio.
3. IF Reduced_Motion becomes set while a transition is running, THEN THE Transition_Controller SHALL cancel the effect, clean up and complete navigation exactly once.

### Requirement 8: Rapid activation and interruption

**User Story:** As a visitor, I want repeated clicks or navigation during the effect to behave predictably, so that I never see duplicate overlays or a stuck screen.

#### Acceptance Criteria

1. WHILE a transition is running, THE Transition_Controller SHALL ignore further activations of the Handoff_Button.
2. WHILE the Scene_Router reports Busy_State, THE Transition_Controller SHALL ignore activations of the Handoff_Button.
3. WHEN the Handoff_Button is activated, THE Transition_Controller SHALL disable the Handoff_Button until the transition ends or is cancelled.
4. IF the route changes during a transition for a reason other than the transition's own navigation, THEN THE Transition_Controller SHALL cancel the effect and clean up without issuing a second navigation.
5. WHEN a transition ends, is cancelled or fails, THE Transition_Controller SHALL remove the Curl_Overlay and Crimson_Thread, stop the Transition_Audio, cancel pending timers and animation frames, and release its Busy_State hold.
6. WHEN a transition ends, is cancelled or fails, THE Transition_Controller SHALL re-enable the Handoff_Button if the Book_Scene remains the active scene.

### Requirement 9: Resize and orientation change

**User Story:** As a visitor on a phone or resized window, I want the transition to stay correct when the viewport changes, so that the screen never shows a broken curl.

#### Acceptance Criteria

1. IF the viewport size or orientation changes while a transition is running, THEN THE Transition_Controller SHALL cancel the curl, clean up and complete navigation exactly once.
2. THE Transition_Controller SHALL work at viewport widths of 360 px, a tablet width and a desktop width.
3. THE Curl_Overlay SHALL have no clipped essential content and no horizontal scrollbar at any supported width.

### Requirement 10: Capture and rendering failure

**User Story:** As a visitor, I want navigation to still work if the effect cannot render, so that a rendering problem never blocks the investigation.

#### Acceptance Criteria

1. IF Snapshot capture throws an error or does not finish within 800 milliseconds, THEN THE Transition_Controller SHALL perform Fallback_Navigation.
2. IF the Curl_Overlay cannot be created or rendered, THEN THE Transition_Controller SHALL perform Fallback_Navigation.
3. IF an unexpected error occurs during the transition, THEN THE Transition_Controller SHALL clean up and perform Fallback_Navigation exactly once if navigation has not already occurred.
4. IF a failure occurs, THEN THE Transition_Controller SHALL log a diagnostic message to the browser console and show no error dialog to the visitor.

### Requirement 11: Accessibility and focus

**User Story:** As a keyboard or screen reader user, I want the transition to keep focus and reading order correct, so that I am never trapped or lost.

#### Acceptance Criteria

1. THE Curl_Overlay SHALL ignore pointer events and SHALL be hidden from assistive technology with `aria-hidden="true"`.
2. WHILE the transition is running, THE Transition_Controller SHALL mark the outgoing Book_Scene as `inert` or equivalent so that it receives no focus.
3. WHEN the transition completes, THE Scene_Router SHALL place focus according to its existing scene-entry behavior for the Evidence_Room, and THE Transition_Controller SHALL leave no focus on a removed element.
4. IF the transition is cancelled with the Book_Scene still active, THEN THE Transition_Controller SHALL restore focus to the Handoff_Button and remove any `inert` attribute it added.
5. THE Transition_Controller SHALL keep the document reading order as the Book_Scene followed by the Evidence_Room, with exactly one active scene exposed to assistive technology at the end of the transition.
6. THE Transition_Controller SHALL produce no content that flashes more than three times per second and no sudden full-viewport luminance change.
7. THE Handoff_Button SHALL keep a visible focus indicator, a minimum target size of 44 by 44 CSS pixels and an accessible name that identifies the case.
8. THE Transition_Controller SHALL use only palette colors defined in the project visual rules and SHALL keep any visible text at a contrast ratio of at least 4.5:1.

### Requirement 12: Scope and constraints

**User Story:** As the project owner, I want the change limited to this feature, so that other rooms, content and history stay untouched.

#### Acceptance Criteria

1. THE implementation SHALL limit code changes to the Transition_Controller, the Archive_Module handoff handler, the necessary integration hooks, the transition styles, the Transition_Audio asset and tests.
2. THE implementation SHALL leave all case JSON files, research content, Evidence Room game logic, other rooms, existing images and Git history unchanged.
3. THE implementation SHALL add no framework, npm dependency, build step, backend or external service.
4. THE implementation SHALL add the Transition_Audio under the existing `assets/` directory with a descriptive filename.
5. THE implementation SHALL create no Git commit and perform no push.

### Requirement 13: Testing

**User Story:** As a maintainer, I want the transition verified on every case and failure path, so that regressions are caught before release.

#### Acceptance Criteria

1. THE test suite SHALL verify the handoff for each of the eight locked cases (FTX, Mt. Gox, Terra / LUNA, BitConnect, OneCoin, Three Arrows Capital, Celsius Network, Thodex), confirming the route `#lab/<Case_ID>` and that the Evidence_Room shows the same case.
2. THE test suite SHALL verify repeated entry and back navigation, confirming a single navigation call and a single history entry per activation.
3. THE test suite SHALL verify Reduced_Motion behavior, confirming no Curl_Overlay and no audio playback.
4. THE test suite SHALL verify rapid repeated activation, confirming one navigation call and one overlay.
5. THE test suite SHALL verify cleanup after completion, cancellation, resize, route interruption, capture failure and audio failure, confirming no leftover overlay, timer, audio, `inert` attribute or disabled button.
6. THE test suite SHALL verify the transition at 360 px, tablet and desktop widths where the test environment allows.
7. WHERE a verification cannot be performed automatically, THE implementation notes SHALL list it as unverified.

### Requirement 14: Documentation and credits

**User Story:** As a reviewer, I want accurate project documentation of what changed and what was tested, so that the submission is honest and traceable.

#### Acceptance Criteria

1. WHEN implementation is complete, THE project SHALL add an entry to `docs/kiro-log.md` with the date, the Kiro feature used, the task, the files Kiro changed, the human review and corrections, and the tests actually run.
2. THE `docs/kiro-log.md` entry SHALL record human review or corrections only where they occurred and SHALL NOT state any that did not occur.
3. THE `docs/kiro-log.md` entry SHALL list verifications that remain unperformed.
4. WHEN the Transition_Audio is added, THE project SHALL add an entry to `assets/CREDITS.md` with the source, tool, creation date and license, stating "unknown" for any field that is not known.
5. THE `assets/CREDITS.md` entry SHALL NOT claim a provenance or license that has not been confirmed.
