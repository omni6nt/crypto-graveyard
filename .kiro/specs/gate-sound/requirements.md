# Gate sound cues

## Goal

Give the entrance and exit gate movements a grounded iron-gate sound while keeping the site's existing sound control and optional-audio behavior.

## Requirements

1. On Enter, wait for the intro film to reach the visible gate opening (about 3.65 seconds into the film), then play a short excerpt from the beginning of the approved recording.
2. On Exit Graveyard, wait for the closing film to reach the visible gate closing (about 3.3 seconds into the film), then play the edited sequence: metal-gate movement followed by the isolated door impact. Do not reverse the opening excerpt or use a recording's quiet tail.
3. Keep both cues softly faded and quiet enough to sit under the existing ambience. Let the closing movement breathe slightly longer, then allow a brief natural resonance after the impact.
4. Play no gate audio while the visitor has sound disabled or the document is hidden. Turning sound off must stop a gate cue without an audible click.
5. If the asset has not decoded promptly, skip the cue rather than playing it late over another scene.
6. Keep the implementation to the shared entrance recording and one small edited closing asset; do not add separate bat, crow, lightning, or wolf cues.
7. Sound is enabled by default on a first visit; a returning visitor's saved choice is respected. Muting fades the ambience to silence without stopping its loop, so enabling sound again fades in at the loop's current position. A hidden tab may suspend the audio context.

## Source

The entrance cue uses `assets/audio/gate-heavy-open-close-pixabay.mp3`. The closing sequence is `assets/audio/gate-close-sequence.mp3`, combining a metal-gate movement excerpt with an isolated closing-door impact. Sources and licenses are recorded in `assets/CREDITS.md`.
