# Requirements Document
<!-- Bone Orchard. Source: ChatGPT spec-holder, v1.0, Nov 15 2026. Do NOT start until Echo Manor passes the Nov 18 gate. -->

## Introduction

Create a short, accessible auditory-memory game using the same BONES Engine that powers Echo Manor.
Players listen to or read a sequence of cues, remember the sequence, and reproduce it using accessible controls.
The game must be completable without vision, stereo hearing, precise timing, or pointer input.

## Glossary

- **System**: The Bone Orchard game application.
- **Cue**: A single bell strike identified by a semantic pitch identifier (low, middle, or high).
- **Pattern**: An ordered sequence of cues for a given round.
- **Round**: One cycle of pattern presentation followed by player reproduction.
- **Assist Mode**: An optional mode (default off, toggled with key A) that enables pitch-name speech and captions during playback and input.
- **Live Region**: An ARIA live region that announces state changes to screen readers.
- **Event Log**: A persistent, accessible history of meaningful game events.
- **Replay**: Repeating the current round's pattern presentation without advancing game state.

## Requirements

### ORCH-01 — Accessible Game Entry
WHEN the player starts Bone Orchard, THE System SHALL explain the pattern-memory mechanic, available controls, and how to replay instructions.

### ORCH-02 — Pattern Generation
WHEN a new round begins, THE System SHALL select a valid pattern from a deterministic seed or predefined pattern set.
THE System SHALL represent the pattern as semantic cue identifiers independent of audio rendering.

### ORCH-03 — Equivalent Cue Presentation
WHEN a pattern cue is presented, THE System SHALL provide a corresponding accessible text label and optional audio signal.
WHERE visual or spatial presentation is enabled, THE System SHALL provide equivalent non-visual and non-spatial information.

### ORCH-04 — Accessible Pattern Input
WHEN the player reproduces a pattern, THE System SHALL accept semantic keyboard actions without requiring pointer gestures.
THE System SHALL allow players to understand the available cue-to-key mappings.
THE System SHALL accept only keys 1, 2, and 3 as bell-strike inputs during the input phase; keys 4, 5, and 6 SHALL produce no game action and SHALL NOT alter the live region, captions, or event log.

### ORCH-05 — Sequence Validation
WHEN the player completes a pattern attempt, THE System SHALL compare the submitted sequence against the expected sequence.
WHEN the answer is correct, THE System SHALL advance to the next round.
WHEN the answer is incorrect, THE System SHALL provide meaningful feedback and a recoverable retry option.

### ORCH-06 — Difficulty Progression
WHEN the player completes a round, THE System SHALL increase difficulty through pattern length or complexity within defined limits.
THE System SHALL NOT require reaction speed or millisecond-accurate input to win.

### ORCH-07 — Replay and Recovery
WHEN the player requests pattern replay via the "Hear the bells again (R)" control, THE System SHALL repeat the pattern without advancing the round or modifying the target pattern.
WHEN a replay request interrupts another replay, THE System SHALL cancel or replace the pending presentation safely.
WHEN the player restarts, THE System SHALL restore a valid initial state.
No prompt or button label SHALL include the phrase "or press 2 to replay".

### ORCH-08 — Accessible Feedback
WHEN a round changes state, THE System SHALL emit exactly one primary semantic announcement for that state transition into the live region.
WHEN feedback is generated, THE System SHALL expose essential information through captions and the shared event log.

### ORCH-09 — Sound Independence
WHEN sound is muted or unavailable, THE System SHALL support a text-based cue presentation mode that preserves the game's sequence-memory mechanic.
THE System SHALL NOT require the player to identify a cue solely by pitch, timbre, or spatial position.

### ORCH-10 — Completion
WHEN the player completes the final round, THE System SHALL announce completion, display a summary, and provide accessible replay and restart actions.

### ORCH-11 — Assist Mode
THE System SHALL provide an Assist mode toggled by key A, which is off by default.
WHEN the player enables Assist mode, THE System SHALL announce "Assist on: bell names will be spoken and shown" in the live region.
WHEN the player disables Assist mode, THE System SHALL announce "Assist off" in the live region.
WHERE Assist mode is enabled, THE System SHALL speak and caption pitch names (low, middle, high) during playback and input.
THE System SHALL describe Assist mode in the L (look) description and in the Help (H) screen.

### ORCH-12 — Pitch-Name Suppression
WHEN Assist mode is OFF, THE System SHALL suppress pitch names from all speech output, captions, event log entries, and button labels at every point during playback and input.
WHEN a playback sequence begins, THE System SHALL announce "Round N: listen to N bells." (where N is the round number and pattern length respectively) and no pitch names.
WHEN each bell plays during playback, THE System SHALL log "Bell M of N rang." (M = position in sequence, N = total bells) with no pitch name.
THE System SHALL present the input prompt as "Enter the N bells. 1 low, 2 middle, 3 high." (N = pattern length for the round).
THE System SHALL NOT expose the labels "Pattern verified", "Pattern mismatch retry", or "Replay expected pattern" in any button label or choice label visible to the player.

### ORCH-13 — Merged Final-Bell Announcement
WHEN the player strikes the final bell of a sequence, THE System SHALL emit exactly one live-region update that combines the bell confirmation, the result (correct or incorrect), and the next-action prompt.
IF the final sequence is correct and the round is not the last, THEN THE System SHALL announce in the form: "[Pitch] bell, N of N. Pattern correct! [Narrative]. Press 1 to begin Round R."
IF the final sequence is incorrect, THEN THE System SHALL announce in the form: "[Pitch] bell, N of N. Pattern incorrect. Listen again. Press 1 to hear Round R."
IF the final sequence is correct and the round is the last, THEN THE System SHALL announce in the form: "[Pitch] bell, N of N. Ritual complete! [Narrative]. You have mastered the Bone Orchard."
WHEN Assist mode is OFF, THE System SHALL substitute the bell's positional label (e.g., "1 of 3") or omit pitch names from the merged announcement so that no pitch name appears in the live-region text.

## Acceptance Criteria

- AC-01: Bone Orchard runs as a separate Vite app using the unmodified BONES Engine.
- AC-02: Players can start and complete the game using keyboard only.
- AC-03: The MVP contains three progressively more difficult pattern-memory rounds.
- AC-04: Every cue has a stable semantic identifier and accessible text label.
- AC-05: The same seed produces the same pattern sequence in automated tests.
- AC-06: Pattern submission compares semantic actions, not audio timing or visual coordinates.
- AC-07: Correct attempts advance; incorrect attempts offer retry without trapping the player.
- AC-08: Replaying a pattern does not alter progress or create duplicate progression events.
- AC-09: Interrupted audio playback cannot alter game state or lose essential information.
- AC-10: Muted/text-only mode supports full completion.
- AC-11: Every meaningful transition produces exactly one primary semantic announcement.
- AC-12: Captions and event history expose essential game information.
- AC-13: Playwright keyboard checks pass; axe reports no critical or serious violations. NVDA testing confirms that instructions, cue presentation, attempts, feedback, and ending are understandable.
- AC-14: Vitest and fast-check validate pattern determinism, progression, retry, and recovery.
- AC-15: With Assist OFF, no pitch names appear in the live region, captions, or event log during playback (Playwright).
- AC-16: With Assist ON, pitch names appear in the live region and captions during playback (Playwright).
- AC-17: Keys 4, 5, and 6 do nothing during input — the live region is unchanged after pressing each of them (Playwright).
- AC-18: The final bell strike causes exactly one live-region update containing the merged last-bell and result announcement (Playwright).
- AC-19: No prompt or button label visible to the player contains the phrase "or press 2 to replay", the label "Pattern verified", "Pattern mismatch retry", or "Replay expected pattern".

## Implementation Tasks

- [ ] T01: Create apps/bone-orchard using Vite and the shared BONES Engine package.
- [ ] T02: Define typed semantic cue identifiers, pattern definitions, and round states.
- [ ] T03: Implement deterministic pattern selection with seedable tests.
- [ ] T04: Implement three rounds with bounded difficulty progression.
- [ ] T05: Create accessible keyboard controls and clear cue-to-key mappings; restrict input-phase bell keys to 1, 2, 3 only (keys 4–6 inert).
- [ ] T06: Add optional distinct sound cues and synchronized visible cue captions; label the replay control "Hear the bells again (R)".
- [ ] T07: Implement text-only presentation mode.
- [ ] T08: Implement semantic sequence comparison, success feedback, retry, and advancement; remove all player-facing instances of "Pattern verified", "Pattern mismatch retry", "Replay expected pattern", and "or press 2 to replay".
- [ ] T09: Implement interruption-safe replay, restart, and completion controls.
- [ ] T10: Connect all meaningful state transitions to the shared announcement and event-log system; use "Round N: listen to N bells." for playback start and "Bell M of N rang." for each bell log entry.
- [ ] T11: Implement the input prompt "Enter the N bells. 1 low, 2 middle, 3 high."
- [ ] T12: Implement Assist mode (key A, default off): toggle pitch-name speech and captions; announce "Assist on: bell names will be spoken and shown" / "Assist off"; document in L description and H help screen.
- [ ] T13: Implement merged final-bell announcement: single live-region update combining bell confirmation, result, and next-action prompt; suppress pitch names in that update when Assist is OFF.
- [ ] T14: Add Vitest and fast-check tests for patterns, attempts, replay, recovery, Assist mode toggling, pitch-name suppression, and merged announcement structure.
- [ ] T15: Add Playwright tests for keyboard navigation, axe accessibility, assist-off pitch suppression (AC-15), assist-on pitch display (AC-16), keys 4–6 inertness (AC-17), and single live-region update on final bell (AC-18).
- [ ] T16: Complete a Windows + NVDA playthrough and document the results.

Note: text mode must not show the whole sequence as a permanent answer — present cues sequentially, support replay, preserve the memory challenge.
