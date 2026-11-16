# BONES Engine Specification (EARS Format)

## 1. Overview
The BONES engine (`packages/bones-engine`) is a headless, declarative state machine and accessibility event orchestrator for web-based interactive audio games.

## 2. EARS Requirements

### 2.1 Ubiquitous Requirements (Always Active)
- **REQ-ENG-UBI-01**: The engine SHALL maintain a single deterministic state machine representing the active step, choices, timers, evidence items, and outcomes.
- **REQ-ENG-UBI-02**: The engine SHALL dispatch all state change announcements to a registered announcement handler that updates an ARIA live region and a structured event log.
- **REQ-ENG-UBI-03**: The engine SHALL support keyboard action mapping without requiring mouse coordinates or pointer events.
- **REQ-ENG-UBI-04**: The engine SHALL remain decoupled from game-specific narratives, assets, and styling.

### 2.2 Event-Driven Requirements (When <event>, the system SHALL <action>)
- **REQ-ENG-EVT-01**: When a state transition occurs, the engine SHALL emit exactly one semantic announcement describing the transition.
- **REQ-ENG-EVT-02**: When the player triggers the "Repeat Last" action (default key `r` or `R`), the engine SHALL re-announce the current step description and available choices.
- **REQ-ENG-EVT-03**: When the player triggers the "Pause" action (default key `p` or `P`), the engine SHALL toggle the pause state and announce "Game paused" or "Game resumed".
- **REQ-ENG-EVT-04**: When the player selects a choice via index or key, the engine SHALL evaluate choice preconditions, apply evidence modifications, and transition to the target step.
- **REQ-ENG-EVT-05**: When an audio cue is triggered with spatial metadata (e.g. pan value between -1.0 and +1.0), the engine SHALL require a non-spatial text label ("left", "right", "center").

### 2.3 State-Driven Requirements (While <state>, the system SHALL <action>)
- **REQ-ENG-STA-01**: While the engine is in a `Paused` state, active step timers SHALL freeze and input actions other than `Unpause` or `Help` SHALL be ignored.
- **REQ-ENG-STA-02**: While in an `Outcome` terminal state, further navigation choices SHALL be disabled and completion metrics SHALL be made queryable.

### 2.4 Unwanted Behavior Requirements (If <condition>, then the system SHALL <action>)
- **REQ-ENG-ERR-01**: If an invalid choice identifier or out-of-range action is received, then the engine SHALL emit an audible/tactile rejection notice without changing the state machine position.
- **REQ-ENG-ERR-02**: If an announcement is emitted while previous speech is playing, then the engine SHALL queue or preempt according to announcement priority (`polite` vs `assertive`) to prevent double-speaking or focus drop.

### 2.5 Optional Feature Requirements (Where <feature>, the system SHALL <action>)
- **REQ-ENG-OPT-01**: Where step timers are configured, the engine SHALL emit countdown warnings at calibrated intervals before auto-selecting the timeout choice.
- **REQ-ENG-OPT-02**: Where evidence items are flagged as secrets, the engine SHALL only disclose them upon explicit query or trigger.
