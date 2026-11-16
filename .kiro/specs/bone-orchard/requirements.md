# Bone Orchard — Requirements
<!-- Copy to .kiro/specs/bone-orchard/requirements.md. Source: ChatGPT spec-holder, v1.0, Nov 15 2026. Do NOT start until Echo Manor passes the Nov 18 gate. -->

## Goal
Create a short, accessible auditory-memory game using the same BONES Engine that powers Echo Manor.
Players listen to or read a sequence of cues, remember the sequence, and reproduce it using accessible controls.
The game must be completable without vision, stereo hearing, precise timing, or pointer input.

## Requirements (EARS)

### ORCH-01 — Accessible Game Entry
WHEN the player starts Bone Orchard, THE SYSTEM SHALL explain the pattern-memory mechanic, available controls, and how to replay instructions.

### ORCH-02 — Pattern Generation
WHEN a new round begins, THE SYSTEM SHALL select a valid pattern from a deterministic seed or predefined pattern set.
THE SYSTEM SHALL represent the pattern as semantic cue identifiers independent of audio rendering.

### ORCH-03 — Equivalent Cue Presentation
WHEN a pattern cue is presented, THE SYSTEM SHALL provide a corresponding accessible text label and optional audio signal.
WHERE visual or spatial presentation is enabled, THE SYSTEM SHALL provide equivalent non-visual and non-spatial information.

### ORCH-04 — Accessible Pattern Input
WHEN the player reproduces a pattern, THE SYSTEM SHALL accept semantic keyboard actions without requiring pointer gestures.
THE SYSTEM SHALL allow players to understand the available cue-to-key mappings.

### ORCH-05 — Sequence Validation
WHEN the player completes a pattern attempt, THE SYSTEM SHALL compare the submitted sequence against the expected sequence.
WHEN the answer is correct, THE SYSTEM SHALL advance to the next round.
WHEN the answer is incorrect, THE SYSTEM SHALL provide meaningful feedback and a recoverable retry option.

### ORCH-06 — Difficulty Progression
WHEN the player completes a round, THE SYSTEM SHALL increase difficulty through pattern length or complexity within defined limits.
THE SYSTEM SHALL NOT require reaction speed or millisecond-accurate input to win.

### ORCH-07 — Replay and Recovery
WHEN the player requests pattern replay, THE SYSTEM SHALL repeat the pattern without advancing the round or modifying the target pattern.
WHEN a replay request interrupts another replay, THE SYSTEM SHALL cancel or replace the pending presentation safely.
WHEN the player restarts, THE SYSTEM SHALL restore a valid initial state.

### ORCH-08 — Accessible Feedback
WHEN a round changes state, THE SYSTEM SHALL emit exactly one primary semantic announcement for that state transition.
WHEN feedback is generated, THE SYSTEM SHALL expose essential information through captions and the shared event log.

### ORCH-09 — Sound Independence
WHEN sound is muted or unavailable, THE SYSTEM SHALL support a text-based cue presentation mode that preserves the game's sequence-memory mechanic.
THE SYSTEM SHALL NOT require the player to identify a cue solely by pitch, timbre, or spatial position.

### ORCH-10 — Completion
WHEN the player completes the final round, THE SYSTEM SHALL announce completion, display a summary, and provide accessible replay and restart actions.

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
- AC-13: Playwright keyboard checks pass; axe reports no critical or serious violations.
- AC-14: NVDA testing confirms that instructions, cue presentation, attempts, feedback, and ending are understandable.
- AC-15: Vitest and fast-check validate pattern determinism, progression, retry, and recovery.

## Implementation Tasks
- [ ] T01: Create apps/bone-orchard using Vite and the shared BONES Engine package.
- [ ] T02: Define typed semantic cue identifiers, pattern definitions, and round states.
- [ ] T03: Implement deterministic pattern selection with seedable tests.
- [ ] T04: Implement three rounds with bounded difficulty progression.
- [ ] T05: Create accessible keyboard controls and clear cue-to-key mappings.
- [ ] T06: Add optional distinct sound cues and synchronized visible cue captions.
- [ ] T07: Implement text-only presentation mode.
- [ ] T08: Implement semantic sequence comparison, success feedback, retry, and advancement.
- [ ] T09: Implement interruption-safe replay, restart, and completion controls.
- [ ] T10: Connect all meaningful state transitions to the shared announcement and event-log system.
- [ ] T11: Add Vitest and fast-check tests for patterns, attempts, replay, and recovery.
- [ ] T12: Add Playwright keyboard and axe tests.
- [ ] T13: Complete a Windows + NVDA playthrough and document the results.

Note: text mode must not show the whole sequence as a permanent answer — present cues sequentially, support replay, preserve the memory challenge.
