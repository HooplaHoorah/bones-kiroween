# BONES Engine — Requirements
<!-- Copy to .kiro/specs/bones-engine/requirements.md. Source: ChatGPT spec-holder, BONES Kiro Specification Pack v1.0, Nov 15 2026 (frozen for Nov 18 gate). -->

## Goal
Build a deterministic, accessibility-first game engine that powers two independent browser games: Echo Manor and Bone Orchard.
All meaningful game state changes must produce semantic events that can be announced, captioned, and logged.
The engine must be reusable without modifying its source code for either game.

## Requirements (EARS)

### ENG-01 — Deterministic State Transitions
WHEN the engine receives a valid player action, THE SYSTEM SHALL evaluate the action against the current state and produce a deterministic next state.
WHEN an action is invalid, THE SYSTEM SHALL preserve the current game state and return a meaningful, non-blocking explanation.

### ENG-02 — Semantic Announcement Contract
WHEN a meaningful game state change occurs, THE SYSTEM SHALL produce exactly one primary semantic announcement for that transition.
THE SYSTEM SHALL expose that announcement independently of any speech, caption, or event-log renderer.

### ENG-03 — Accessible Input
THE SYSTEM SHALL expose semantic player actions that do not depend on pointer input, gestures, or visual coordinates.
WHEN the keyboard-only interface invokes a valid action, THE SYSTEM SHALL process it through the same action handler used by any other input method.

### ENG-04 — Spatial Information Equivalence
WHERE a game uses directional or spatial audio, THE SYSTEM SHALL provide equivalent essential information through text and non-spatial semantic cues.
THE SYSTEM SHALL NOT require stereo hearing or sound localization to complete a mandatory objective.

### ENG-05 — Interrupt-Safe Output
WHEN a new announcement supersedes a pending announcement, THE SYSTEM SHALL apply a documented interruption policy without corrupting game state or creating duplicate events.
WHEN speech output is disabled, interrupted, or unavailable, THE SYSTEM SHALL preserve all essential information in captions and an accessible event log.

### ENG-06 — Focus and Recovery
WHEN a player enters a new screen or game state, THE APPLICATION SHALL maintain or restore predictable keyboard focus using the engine's focus metadata.
WHEN a player restarts or returns to a recoverable state, THE SYSTEM SHALL restore a valid game state without requiring a page reload.

### ENG-07 — Visible Captions and Event History
WHEN a semantic announcement is emitted, THE SYSTEM SHALL make its text available to a persistent event history and visible caption renderer.
WHEN audio is muted, THE SYSTEM SHALL continue generating captions and event-log entries for essential game information.

### ENG-08 — Shared Game Definition
THE SYSTEM SHALL load both games from typed game definitions and shared transition interfaces.
THE SYSTEM SHALL NOT contain game-specific room names, narrative scripts, puzzles, rhythm patterns, or endings.

### ENG-09 — Testability
WHEN a state transition is evaluated, THE SYSTEM SHALL expose enough structured information for automated tests to verify the next state, announcement, available actions, and recovery behavior.
THE SYSTEM SHALL support deterministic replay of a sequence of actions from a known initial state.

### ENG-10 — Safety and Privacy
THE SYSTEM SHALL run locally in the browser without requiring accounts, microphone access, telemetry, or external AI inference.

## Acceptance Criteria
- AC-01: A valid action generates a predictable next state.
- AC-02: Each meaningful state transition produces exactly one primary semantic announcement.
- AC-03: Invalid actions do not corrupt progression and return accessible feedback.
- AC-04: A complete game flow works using keyboard only.
- AC-05: Essential spatial information has a non-spatial equivalent.
- AC-06: Interrupting output cannot lose game state or erase essential information.
- AC-07: Muted play preserves captions and event history.
- AC-08: Focus never becomes trapped in an inaccessible control or hidden interface.
- AC-09: Echo Manor and Bone Orchard use the same shared engine without game-specific engine modifications.
- AC-10: Vitest and fast-check verify determinism, announcement count, valid transitions, and recovery.
- AC-11: Playwright verifies keyboard navigation and displayed announcements; axe reports no critical or serious violations in tested screens.
- AC-12: The engine runs without network connectivity after application assets have loaded.

## Implementation Tasks
- [ ] T01: Create packages/bones-engine with TypeScript types for State, Action, Transition, SemanticEvent, Announcement, FocusTarget, and GameDefinition.
- [ ] T02: Implement a pure deterministic transition function with explicit invalid-action results.
- [ ] T03: Implement a semantic event factory with stable event IDs and exactly one primary announcement per meaningful state transition.
- [ ] T04: Implement a shared announcement dispatcher with interruption and deduplication policies.
- [ ] T05: Implement caption and bounded event-log adapters using the same semantic event stream.
- [ ] T06: Define input, focus, restart, replay, and recovery interfaces.
- [ ] T07: Define optional audio cue metadata and mandatory non-spatial alternatives.
- [ ] T08: Build Vitest unit tests for state transitions, event emission, and invalid actions.
- [ ] T09: Build fast-check property tests for determinism, exactly-once announcements, recovery, and valid state invariants.
- [ ] T10: Create a minimal browser integration harness and Playwright keyboard/accessibility tests.
- [ ] T11: Document the shared game definition API and two-app reuse contract.

## Interpretation note
The engine emits one primary announcement per committed meaningful transition. Captions, NVDA output and the event log are different representations of that same event — not three independent announcements. Invalid-action feedback is a distinct, non-transition event and must not increment the transition count. (A browser cannot guarantee the OS screen reader speaks exactly once.)
