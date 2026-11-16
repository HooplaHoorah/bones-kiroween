# Echo Manor — Requirements
<!-- Copy to .kiro/specs/echo-manor/requirements.md. Source: ChatGPT spec-holder, v1.0, Nov 15 2026. -->

## Goal
Create a short, accessible supernatural exploration game built entirely on the BONES Engine.
The initial milestone is a complete one-room vertical slice that can be played without vision or pointer input.

## Requirements (EARS)

### ECHO-01 — Accessible Game Entry
WHEN the player starts Echo Manor, THE SYSTEM SHALL announce the current location, immediate situation, and available actions.
THE SYSTEM SHALL expose all required controls through keyboard-accessible semantic elements.

### ECHO-02 — Room Exploration
WHEN the player inspects the room, THE SYSTEM SHALL provide an understandable description of relevant objects, exits, and available interactions.
WHEN an object becomes important to progression, THE SYSTEM SHALL identify it through semantic information rather than visual appearance alone.

### ECHO-03 — Meaningful Choice
WHEN the player selects an available action, THE SYSTEM SHALL update the game state according to the shared BONES Engine transition contract.
WHEN the player selects an unavailable action, THE SYSTEM SHALL explain why the action cannot currently be completed.

### ECHO-04 — Audio and Non-Spatial Equivalence
WHERE a sound suggests a location, object, or threat, THE SYSTEM SHALL provide an equivalent descriptive cue that does not require stereo sound or spatial hearing.

### ECHO-05 — Accessible Puzzle
WHEN the player discovers the required clues, THE SYSTEM SHALL enable the puzzle's valid resolution.
WHEN the player attempts an incorrect solution, THE SYSTEM SHALL provide recoverable feedback without ending the game or trapping progression.

### ECHO-06 — Recoverable Navigation
WHEN the player requests available actions, THE SYSTEM SHALL provide the current action list without changing the narrative state.
WHEN the player requests a repeat or summary, THE SYSTEM SHALL provide the last essential information without advancing the story.

### ECHO-07 — Caption and Event Log
WHEN narrative events or important sound cues occur, THE SYSTEM SHALL display corresponding captions and preserve meaningful events in the log.
WHEN the game is muted, THE SYSTEM SHALL remain fully playable.

### ECHO-08 — Completion
WHEN the player resolves the room's final objective, THE SYSTEM SHALL announce an unambiguous ending and provide an accessible restart action.

### ECHO-09 — Expanded Experience
WHERE the November 18 accessibility gate has passed, THE SYSTEM MAY expand the experience to additional connected rooms, meaningful choices, and endings without modifying the shared engine.

## Acceptance Criteria
### Mandatory November 18 Gate
- AC-01: A one-room game loads with keyboard focus in a predictable location.
- AC-02: A player can inspect the room and understand its objects using keyboard and NVDA.
- AC-03: At least one puzzle has a discoverable clue, an incorrect attempt, and a successful solution.
- AC-04: Every meaningful state transition generates one primary semantic announcement.
- AC-05: Spatial audio is not required for success.
- AC-06: The player can repeat instructions, inspect available actions, and restart.
- AC-07: Captions and event history work while muted.
- AC-08: A complete win state is reachable without a mouse or visual information.
- AC-09: Playwright keyboard checks pass and axe reports no critical or serious violations.
- AC-10: A real NVDA walkthrough on Windows confirms that progression and recovery are understandable.
### Optional Expansion After Gate
- AC-11: Up to three connected rooms.
- AC-12: At least two meaningful choices.
- AC-13: Up to two distinct endings.
- AC-14: Expanded content passes the same engine invariants and accessibility tests.

## Implementation Tasks
- [ ] T01: Create apps/echo-manor using Vite and the shared BONES Engine package.
- [ ] T02: Write a one-room game definition containing location, objects, actions, puzzle, and ending.
- [ ] T03: Implement accessible location descriptions and available-action controls.
- [ ] T04: Implement a clue-driven puzzle with recoverable incorrect attempts.
- [ ] T05: Connect semantic events to the shared caption, announcement, and log adapters.
- [ ] T06: Add a decorative sound cue with an equivalent non-spatial description.
- [ ] T07: Implement repeat, summary, restart, and accessible completion behavior.
- [ ] T08: Add Vitest tests for puzzle and ending progression.
- [ ] T09: Add Playwright keyboard and axe checks.
- [ ] T10: Conduct and record the November 18 Windows + NVDA gate walkthrough.
- [ ] T11: Only after the gate passes, consider additional rooms, choices, and endings.

Scope note: the one-room spike is a real playable artifact, not throwaway. During the gate period do not spend time on shaders, animations, 3D navigation or dramatic sound effects.
