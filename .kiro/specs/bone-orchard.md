# Bone Orchard Specification (EARS Format)

## 1. Overview
Bone Orchard (`apps/bone-orchard/`) is an auditory rhythm and pattern-matching game where players listen to distinct bone percussion rhythms and repeat them back using keyboard sequences.

## 2. EARS Requirements

### 2.1 Ubiquitous Requirements
- **REQ-ORC-UBI-01**: Bone Orchard SHALL display all rhythm beats and sequence feedback visually in real time with high contrast and captions.
- **REQ-ORC-UBI-02**: The game documentation SHALL clearly state that the rhythm pattern matching mechanic requires hearing, while providing visual beat indicators for partial accessibility.

### 2.2 Event-Driven Requirements
- **REQ-ORC-EVT-01**: When a round starts, the game SHALL play an auditory bone percussion pattern.
- **REQ-ORC-EVT-02**: When the player presses key inputs matching the demonstrated pattern, the game SHALL provide distinct auditory and visual confirmation cues.
- **REQ-ORC-EVT-03**: When three consecutive patterns of increasing complexity are completed, the game SHALL transition to the victory outcome.
- **REQ-ORC-EVT-04**: When the player requests a replay via key `R`, the game SHALL replay the current pattern without penalty.

### 2.3 State-Driven Requirements
- **REQ-ORC-STA-01**: While a pattern is being demonstrated by the game, player input SHALL be buffered or locked to prevent premature inputs.

### 2.4 Unwanted Behavior Requirements
- **REQ-ORC-ERR-01**: If an incorrect key is pressed during pattern reproduction, the game SHALL sound a dissonant bone clack, announce "Pattern broken. Try again.", and offer an automatic replay.
