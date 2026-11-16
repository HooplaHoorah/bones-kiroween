# Accessibility Contract Steering

This project is an accessibility-first horror game platform. The following 5-rule contract governs all engine and application development and is continuously validated through automated property-based tests, accessibility trees, and screen reader verification:

## 1. Complete Semantic Announcements
- Every meaningful state change in the engine MUST emit a semantic announcement.
- Announcements MUST route to a single ARIA live region (`aria-live="polite"` or `assertive` for critical interrupts).
- State transitions MUST never produce duplicate announcements or silent dead ends.
- The property test `every state transition produces exactly one announcement` is a required release gate.

## 2. Universal Keyboard Reachability
- Every interactive action MUST be operable using keyboard input alone.
- No mouse, touch, or pointer device is required anywhere.
- Clear default keybindings (`Arrow keys`, `Enter`, `Space`, `1-9`, `P`, `R`, `Q`, `H`, `M`) MUST be documented and announced.

## 3. Spatial Redundancy
- Any directional or spatial audio cues (e.g. stereo panning, attenuation, spatial reverberation) MUST be accompanied by an explicit non-spatial equivalent in speech and text (e.g., "to your left", "in the distance ahead").
- Players relying on mono audio, single-sided hearing, or screen reader descriptions must have identical information parity.

## 4. Interrupt Safety, No Focus Traps, and State Recoverability
- Audio cues and speech MUST be interrupt-safe: new speech or player actions must cleanly preempt or queue according to priority without audio glitching.
- Sound cues MUST NOT drown out or mask spoken screen reader speech or game speech. Gain levels for sound effects must be attenuated (ducked) under speech.
- Focus traps are strictly prohibited. Tab and arrow navigation must remain bounded or explicitly cyclic.
- Every state MUST be recoverable:
  - **Repeat Last (`R`)**: Repeats the current step description and available actions.
  - **Pause (`P`)**: Pauses timers and audio.
  - **Help / Inventory (`H` / `I`)**: Discloses keybindings and gathered evidence.
  - **Quit / Reset (`Q`)**: Returns cleanly to title / menu.

## 5. Dual Presentation: Visible Event Log + Synchronized Captions
- A visible, high-contrast, scrolling event log and synchronized caption area MUST mirror all audio cues, speech, and state transitions in real time.
- Captions and logs allow sighted and muted judges to experience the game legibly, and support deaf and hard-of-hearing players for narrative content.
- Be precise in claims: BONES is designed for blind and low-vision players. Captions/logs provide narrative accessibility, but auditory rhythm/pattern gameplay (such as in Bone Orchard) is not deaf-accessible. Never claim blind user testing unless certified testing actually took place.
