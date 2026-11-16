# Echo Manor Specification (EARS Format)

## 1. Overview
Echo Manor (`apps/echo-manor/`) is an interactive audio-first gothic horror game where the player escapes a Victorian manor using sound cues, spatial acoustic landmarks, and spoken narratives.

## 2. EARS Requirements

### 2.1 Ubiquitous Requirements
- **REQ-ECH-UBI-01**: Echo Manor SHALL render all room descriptions, clues, and feedback into synchronized text captions and a visible event log alongside audio cues.
- **REQ-ECH-UBI-02**: Echo Manor SHALL support complete keyboard-only traversal using number keys (`1`, `2`, `3`), Enter, Space, and hotkeys (`R` for Repeat, `P` for Pause, `H` for Help).

### 2.2 Event-Driven Requirements
- **REQ-ECH-EVT-01**: When entering Room 1, the game SHALL read the room description aloud and display it in captions.
- **REQ-ECH-EVT-02**: When the clue in Room 1 triggers, the game SHALL announce "a key glints to your left", speak the directional cue "left", and trigger a left-panned metallic shimmer sound cue.
- **REQ-ECH-EVT-03**: When the player selects "Pick up the key", the game SHALL update inventory evidence, play a pickup audio cue, and announce "Key acquired. A heavy wooden door stands before you."
- **REQ-ECH-EVT-04**: When the player selects "Open the door" while possessing the key, the game SHALL unlock the door, play an unlatch audio cue, and announce "You escaped the first room."

### 2.3 State-Driven Requirements
- **REQ-ECH-STA-01**: While audio cues are playing, synthesized sound effect gain SHALL duck under speech synthesis volume to ensure zero masking of spoken dialogue.

### 2.4 Unwanted Behavior Requirements
- **REQ-ECH-ERR-01**: If the player attempts to open the door before acquiring the key, the game SHALL announce "The door is locked tight. You need a key." without exiting Room 1.
