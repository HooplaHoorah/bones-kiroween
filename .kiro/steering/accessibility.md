---
inclusion: always
---
<!-- Copy to .kiro/steering/accessibility.md. Source: ChatGPT spec-holder, v1.0, Nov 15 2026. -->

# BONES Accessibility Contract

## Authority
This file defines five non-negotiable accessibility rules for the BONES Engine, Echo Manor, and Bone Orchard. They apply to new features, code generation, refactoring, tests, and bug fixes.
Accessibility is an engine invariant, not optional polish. Do not bypass these rules to simplify implementation. If a requirement conflicts with an implementation choice, preserve the contract and revise the design.

## RULE 1 — One Announcement Per State Change
Every meaningful committed game state transition MUST produce exactly one primary semantic announcement.
- Emit a typed semantic event for each meaningful transition, with stable identifiers.
- Derive accessible speech, captions, and event-log entries from the same event.
- Do not generate separate narrative announcements in different UI components, or duplicates on rerender.
- Repeat, Help, and invalid input may generate feedback events but MUST NOT falsely advance game state.
- Do not equate an announcement event with guaranteed OS speech delivery.
TEST: For every committed meaningful transition, primaryAnnouncementCount === 1.

## RULE 2 — Keyboard-Only Operation
Every required interaction MUST be operable without mouse, touch, or visual coordinates.
- Prefer native HTML buttons/controls; logical keyboard order; visible focus indicators.
- Never require dragging, hovering, gestures, or pointer-only interactions. No positive tabindex.
- All menus, puzzles, actions, restart controls, and settings are keyboard-accessible.
TEST: A player can complete each game using keyboard only.

## RULE 3 — Non-Spatial Alternatives
Essential gameplay information MUST NOT depend exclusively on spatial audio or visual position.
- Text descriptions for all essential directional/spatial cues; no stereo hearing required.
- No mandatory clue only through pitch, direction, color, or animation. Equivalent semantic cue labels.
- Keep decorative sound distinct from essential info. Mute and text-only are supported modes.
TEST: Every required objective remains solvable in mono-audio and muted/text-only modes.

## RULE 4 — Interrupt-Safe, Trap-Free, Recoverable
- Documented announcement priority policy; no uncontrolled speech queues; preserve essential events in history.
- Never use audio playback completion to commit state changes.
- Predictable focus; never hide the only available action; no keyboard/focus traps.
- Accessible repeat, restart, recovery. Invalid input cannot corrupt progression. Timers cannot block mandatory objectives.
TEST: Interrupted playback, invalid input, and restart leave the system in valid, recoverable states.

## RULE 5 — Visible Event Log and Captions
- Captions stay available when muted; event log preserves text and order of meaningful events.
- Single semantic event source for captions, history, and announcements.
- Captions as real text (not canvas/images), legible contrast, scalable. No auto-scroll that steals focus.
- Event history keyboard- and AT-accessible. No color-only status. Captions for essential audio cues.
TEST: Muted play retains essential captions and an accessible, navigable event history.

## Implementation Guidance
Stack: TypeScript, Vite, Vitest, fast-check, Playwright, axe-core.
- Shared engine in packages/bones-engine; game behavior in its app; both apps use the engine unmodified.
- State transitions independent of UI rendering and audio playback. Deterministic over generated narrative. No network dependencies unless an approved spec requires it.
- Announcement architecture: typed semantic event records; live-region presenter, caption renderer and event history are subscribers. Not inside UI component lifecycle logic.
- Speech policy: let the accessibility tree + NVDA handle speech. Web Audio for game cues only. No browser TTS on top of NVDA by default.

Screen reader: test with NVDA on Windows; semantic HTML + carefully scoped live regions; don't move focus on every narrative event; don't announce the whole log via a live region; axe passing is necessary but not sufficient.

Property tests: valid transitions preserve invariants; determinism; exactly one primary announcement per meaningful transition; invalid inputs can't cause illegal progression; recovery returns valid states; audio interruption can't mutate state.

## Definition of Done
1. Semantic behavior defined. 2. Keyboard interaction works. 3. Non-spatial alternatives exist. 4. Interruption/recovery safe. 5. Captions and history correct. 6. Automated tests pass. 7. Screen-reader path manually verified when affected.
Prioritize correct state behavior and accessibility invariants before animations, effects, or extra narrative.
