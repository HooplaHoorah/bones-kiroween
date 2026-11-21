# Implementation Plan: Bone Orchard Feature Update

## Overview

Surgical changes to bring the existing Bone Orchard app into full conformance with the requirements. All tasks modify existing files; no new files are created and the BONES Engine package is not touched. The order keeps Vitest green after every save: `game.ts` is cleaned first so unit tests that read its strings still pass with updated assertions, then `main.ts` is updated to implement the runtime behaviour the new Playwright tests expect.

## Tasks

- [x] 1. Clean up `game.ts` step definitions
  - [x] 1.1 Strip pitch-sequence text and "or press 2 to replay" from playback `spokenCue` fields
    - In `round1_playback`: change `spokenCue` from `'Round 1 pattern: low, high, middle. Press 1 when ready to enter your sequence, or press 2 to replay.'` to `'Round 1: listen to 3 bells. Press 1 when ready to enter your sequence.'`
    - Apply the same pattern to `round2_playback` (`'Round 2: listen to 4 bells. Press 1 when ready to enter your sequence.'`) and `round3_playback` (`'Round 3: listen to 5 bells. Press 1 when ready to enter your sequence.'`)
    - _Requirements: ORCH-07, ORCH-12_

  - [x] 1.2 Strip pitch-sequence text from playback `description` fields
    - In `round1_playback`: remove pitch-word list from description; keep narrative flavour text (e.g., `'The bells resonate in sequence. Remember the order.'`)
    - Apply the same cleanup to `round2_playback` and `round3_playback`
    - _Requirements: ORCH-12_

  - [x] 1.3 Update input step `spokenCue` fields to the canonical prompt
    - In `round1_input`: change `spokenCue` to `'Enter the 3 bells. 1 low, 2 middle, 3 high.'`
    - In `round2_input`: `'Enter the 4 bells. 1 low, 2 middle, 3 high.'`
    - In `round3_input`: `'Enter the 5 bells. 1 low, 2 middle, 3 high.'`
    - _Requirements: ORCH-11, ORCH-12_

  - [x] 1.4 Remove debug-choice entries from input step `choices` arrays
    - From `round1_input.choices`: remove the objects with `id: 'round1_success'`, `id: 'round1_retry'`, and `id: 'replay_pattern_help'`
    - From `round2_input.choices`: remove `id: 'round2_success'`, `id: 'round2_retry'`, `id: 'replay_pattern_help2'`
    - From `round3_input.choices`: remove `id: 'round3_success'`, `id: 'round3_retry'`, `id: 'replay_pattern_help3'`
    - Add a JSDoc comment above each input step explaining that `handleStrikeInput()` calls `selectChoice()` directly by ID; the step does not need to list these choices for `selectChoice` to resolve them
    - _Requirements: ORCH-12 (AC-19)_

  - [x] 1.5 Rename replay-choice labels to "Hear the bells again"
    - In `round1_playback`: change replay choice `label` from `'Replay the spirit bell pattern'` to `'Hear the bells again (R)'`
    - Apply the same rename to `round2_playback` (`replay_sequence2`) and `round3_playback` (`replay_sequence3`)
    - _Requirements: ORCH-07_

- [x] 2. Update `bone-orchard.test.ts` unit tests
  - [x] 2.1 Fix the "progresses to round 1 playback" test
    - Remove the assertion `expect(sm.getCurrentStep().spokenCue).toContain('low, high, middle')`
    - Add assertion `expect(sm.getCurrentStep().spokenCue).toContain('Round 1: listen to 3 bells')`
    - Add assertion `expect(sm.getCurrentStep().spokenCue).not.toContain('or press 2 to replay')`
    - _Requirements: ORCH-07, ORCH-12_

  - [x] 2.2 Fix the "progresses through Round 2" test
    - Remove assertion `expect(sm.getCurrentStep().spokenCue).toContain('middle, low, high, middle')`
    - Add assertion `expect(sm.getCurrentStep().spokenCue).toContain('Round 2: listen to 4 bells')`
    - _Requirements: ORCH-12_

  - [x] 2.3 Fix the "progresses through Round 3" test
    - Remove assertion `expect(sm.getCurrentStep().spokenCue).toContain('high, middle, low, middle, high')`
    - Add assertion `expect(sm.getCurrentStep().spokenCue).toContain('Round 3: listen to 5 bells')`
    - _Requirements: ORCH-12_

  - [x] 2.4 Add unit tests for forbidden phrases in step definitions
    - Iterate all steps returned by `createBoneOrchardConfig()`; for each step assert that neither `spokenCue` nor `description` contains `'or press 2 to replay'`, `'Pattern verified'`, `'Pattern mismatch retry'`, or `'Replay expected pattern'`
    - _Requirements: ORCH-07, ORCH-12 (AC-19)_

  - [ ]* 2.5 Add property test: pattern determinism (Property 1)
    - Use `fast-check`: `fc.assert(fc.property(fc.integer({min:1,max:3}), round => { const p1 = ROUND_PATTERNS[round]; const p2 = ROUND_PATTERNS[round]; return p1.every((v,i)=>v===p2[i]) && p1 !== p2; }))`
    - Verify the arrays are equal in value but confirm no call mutates the source array by checking that `[...ROUND_PATTERNS[1]]` still equals `ROUND_PATTERNS[1]` after spreading twice
    - Tag: `// Feature: bone-orchard, Property 1: pattern determinism`
    - _Requirements: ORCH-02 (AC-05, AC-14)_

  - [ ]* 2.6 Add property test: semantic sequence comparison (Property 2)
    - Generate two arbitrary `string[]` of equal length drawn from `['bell_low','bell_mid','bell_high']`
    - Verify that the match result equals `a.every((v,i)=>v===b[i])`
    - Tag: `// Feature: bone-orchard, Property 2: semantic sequence comparison`
    - _Requirements: ORCH-05 (AC-06, AC-14)_

  - [ ]* 2.7 Add property test: Assist mode toggle round-trip
    - Generate `fc.boolean()` as the initial `assistMode` value; toggle on then off; assert the final value equals the initial value
    - Tag: `// Feature: bone-orchard, Property: assist mode idempotence`
    - _Requirements: ORCH-11_

- [x] 3. Checkpoint — ensure all Vitest unit tests pass
  - Ensure all tests pass before proceeding to `main.ts`. Ask the user if anything is unclear.

- [x] 4. Update `main.ts` — Assist mode, merged final-bell, and input hardening
  - [x] 4.1 Declare module-level flags
    - Add `let assistMode = false;` and `let skipNextAnnouncement = false;` after the existing `let playerSequence: string[] = [];` declaration
    - _Requirements: ORCH-11, ORCH-13_

  - [x] 4.2 Add key A handler for Assist toggle
    - In the `window.addEventListener('keydown', ...)` capture-phase listener (the one that handles `1`, `2`, `3`, `R` during input steps), add a new branch before the input-step block:
      ```ts
      if ((e.key || '').toLowerCase() === 'a' || e.code === 'KeyA') {
        e.preventDefault();
        e.stopImmediatePropagation();
        assistMode = !assistMode;
        const msg = assistMode
          ? 'Assist on: bell names will be spoken and shown'
          : 'Assist off';
        stateMachine.getAnnouncer().announce(msg, { priority: 'assertive' });
        return;
      }
      ```
    - _Requirements: ORCH-11_

  - [x] 4.3 Block keys 4, 5, 6 during input phase
    - In the same `keydown` capture listener, inside the input-step branch (`round1_input` / `round2_input` / `round3_input`), add a guard after the `1`/`2`/`3`/`R` branches:
      ```ts
      if (['4','5','6'].includes(key) || ['Digit4','Digit5','Digit6','Numpad4','Numpad5','Numpad6'].includes(code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return; // no live region, caption, or log update
      }
      ```
    - _Requirements: ORCH-04 (AC-17)_

  - [x] 4.4 Update `playPatternCues()` signature and body for Assist-aware output
    - Change the function signature to `function playPatternCues(currentAssistMode: boolean): void`
    - Update the `scheduler.playSequence` per-item callback:
      - When `currentAssistMode` is `true`: caption = `${cue.name} (${cue.pitchWord})`, log = `CUE ${index+1}/${pattern.length}: ${cue.name} (${cue.pitchWord})`
      - When `currentAssistMode` is `false`: caption = `Bell ${index+1} of ${pattern.length}`, log = `Bell ${index+1} of ${pattern.length} rang.`
    - Replace the single `updateLiveAnnouncer` call in `handleAnnouncement` that currently triggers playback with a call that sets the live region to `Round ${round}: listen to ${pattern.length} bells.` before the sequence starts (no pitch names regardless of mode)
    - Update the `playbackCompleteTimer` summary in the `onComplete` callback:
      - Assist ON: `Round ${round} pattern complete: ${pitchList}. Press 1 when ready, or R to replay.`
      - Assist OFF: caption = `Round ${round} playback complete. Press 1 when ready, or R to replay.`
    - Update every call site of `playPatternCues()` to pass `assistMode`
    - _Requirements: ORCH-12, ORCH-08 (AC-15, AC-16)_

  - [x] 4.5 Update `renderInputMode()` signature and button labels for Assist mode
    - Change the function signature to `function renderInputMode(currentAssistMode: boolean): void`
    - Bell strike buttons:
      - Assist ON: `aria-label` = `Strike ${cue.name} (${cue.pitchWord}), Key ${cue.keyLabel}`; button text = `Strike ${cue.name} (${cue.pitchWord}) [${cue.keyLabel}]`
      - Assist OFF: `aria-label` = `Strike Bell ${cue.keyNumber}, Key ${cue.keyLabel}`; button text = `Strike Bell ${cue.keyNumber} [${cue.keyLabel}]`
    - Rename the replay button text from `'Replay Expected Pattern [R]'` to `'Hear the bells again (R)'`; update `aria-label` to match
    - Remove the `selectChoice('replay_pattern_help*')` calls from the replay button click handler; call `playPatternCues(assistMode)` directly after resetting `playerSequence = []` and transitioning to the matching playback step via `selectChoice`
    - Update the call site in `renderChoices()` to pass `assistMode`
    - _Requirements: ORCH-07, ORCH-11, ORCH-12_

  - [x] 4.6 Update `handleStrikeInput()` for merged final-bell announcement
    - Change signature to `function handleStrikeInput(cueId: string, currentAssistMode: boolean): void`
    - For non-final bells (unchanged logic): caption and log entries must omit pitch names when `currentAssistMode` is `false`; include them when `true`
    - For the final bell (`playerSequence.length === pattern.length` after push):
      - Build the merged string per the design's Merged-Announcement Format Table (see design.md §Merged-Announcement Format Table); use `cue.pitchWord` with capital first letter when Assist ON; use `Bell N of N` when Assist OFF
      - Call `updateLiveAnnouncer(mergedString)` immediately
      - Set `captionDisplay.textContent` and call `appendLog` using the bell-position-only text (no pitch if Assist OFF)
      - Reset `playerSequence = []`
      - Set `skipNextAnnouncement = true` immediately before calling `stateMachine.selectChoice(...)` inside the `setTimeout`
    - Update all call sites (`keydown` handler keys 1/2/3, the three `click` handlers in `renderInputMode`) to pass `assistMode`
    - _Requirements: ORCH-13 (AC-18)_

  - [x] 4.7 Update `handleAnnouncement()` to respect `skipNextAnnouncement`
    - At the top of `handleAnnouncement`, before any DOM writes, add:
      ```ts
      if (skipNextAnnouncement) {
        skipNextAnnouncement = false;
        return;
      }
      ```
    - _Requirements: ORCH-08, ORCH-13 (AC-11)_

  - [x] 4.8 Update the L (look) and H (help) announcement text to mention Assist
    - In `describeRoundAndControls()`: append `' Press A to toggle Assist mode (currently ${assistMode ? "on" : "off"}).'` to all three branches (input, playback, and fallback)
    - In the `onHelp` callback: append `' Press A to toggle Assist mode — when on, bell pitch names are spoken and captioned.'` to the help string
    - _Requirements: ORCH-11_

- [x] 5. Update `index.html` — Assist button and controls legend
  - [x] 5.1 Add Assist toggle button to the quick controls bar
    - In the `<section aria-label="Quick controls">` block, add after the Mute button:
      ```html
      <button id="assist-btn" class="choice-btn" style="width: auto; padding: 0.5rem 1rem; font-size: 0.95rem;" type="button" aria-pressed="false">
        Assist Mode (A)
      </button>
      ```
    - _Requirements: ORCH-11_

  - [x] 5.2 Add key A entry to the controls legend
    - In the `<nav aria-label="Game shortcuts" class="controls-legend">` block, add after the `<kbd>H</kbd> Help` entry:
      ```html
      <span><kbd>A</kbd> Assist Mode</span>
      ```
    - _Requirements: ORCH-11_

  - [x] 5.3 Wire the Assist button in `main.ts`
    - Retrieve `document.getElementById('assist-btn') as HTMLButtonElement` alongside the other button declarations at the top of `main.ts`
    - Add a `click` listener that toggles `assistMode`, updates `aria-pressed`, and fires the same announcement as the key A handler
    - _Requirements: ORCH-11_

- [ ] 6. Checkpoint — ensure all Vitest unit tests still pass after `main.ts` and `index.html` changes
  - Ensure all tests pass. Ask the user if anything is unclear.

- [ ] 7. Update `spike.playwright.test.ts` — align existing tests and add AC-15 through AC-18
  - [ ] 7.1 Update test (e): remove stale pitch-word assertions during Assist-OFF input
    - Remove the per-strike assertions that `captionDisplay` and `liveAnnouncer` contain `'low'` / `'high'` / `'middle'` after striking keys 1, 3, 2
    - Add assertions that captions contain `'Bell 1 of 3'`, `'Bell 2 of 3'`, `'Bell 3 of 3'` respectively, and that live region does **not** contain the pitch words `'low'`, `'middle'`, `'high'` after each strike
    - _Requirements: ORCH-12 (AC-15)_

  - [ ] 7.2 Update test (e): fix input-mode announcement assertion
    - Replace `expect(await liveAnnouncer.textContent()).toContain('Enter the 3-bell sequence: low, high, middle')` with `expect(await liveAnnouncer.textContent()).toContain('Enter the 3 bells. 1 low, 2 middle, 3 high.')`
    - _Requirements: ORCH-11 (AC-13)_

  - [ ] 7.3 Update test (f): fix Round 1 playback announcement assertion
    - Replace `expect(patternText).toContain('Round 1 pattern: low, high, middle')` with `expect(patternText).toContain('Round 1: listen to 3 bells')`
    - _Requirements: ORCH-12 (AC-15)_

  - [ ] 7.4 Update test (f): fix per-bell caption and summary caption assertions during playback
    - Replace the `captionHas('Low Bell (low)')` etc. assertions with `captionHas('Bell 1 of 3')`, `captionHas('Bell 2 of 3')`, `captionHas('Bell 3 of 3')` (Assist is OFF in test f)
    - Replace `captionHas('Round 1 pattern complete: Low Bell (low), High Bell (high), Middle Bell (middle)')` with `captionHas('Round 1 playback complete')`
    - _Requirements: ORCH-12 (AC-15)_

  - [ ] 7.5 Update test (f): fix Round 2 and Round 3 live-region assertions
    - Replace `expect(await live.textContent()).toContain('Round 2 pattern: middle, low, high, middle')` with `toContain('Round 2: listen to 4 bells')`
    - Replace `expect(await live.textContent()).toContain('Round 3 pattern: high, middle, low, middle, high')` with `toContain('Round 3: listen to 5 bells')`
    - _Requirements: ORCH-12 (AC-13)_

  - [ ] 7.6 Add test (g): AC-15 — Assist OFF pitch suppression during playback
    - Start game, advance to Round 1 playback with Digit1
    - Install a `MutationObserver` on `#aria-live-announcer` to collect all non-empty `textContent` values during playback
    - Wait for the playback-complete caption to appear (poll for `'playback complete'` in caption), then stop the observer
    - Assert that none of the collected live-region strings contain the standalone words `'low'`, `'middle'`, or `'high'` (case-insensitive)
    - _Requirements: ORCH-12 (AC-15)_

  - [ ] 7.7 Add test (h): AC-16 — Assist ON pitch display during playback
    - Start game, press A (Assist on), assert live region contains `'Assist on: bell names will be spoken and shown'`
    - Advance to Round 1 playback
    - Wait for the first bell caption to appear; assert it contains the expected `pitchWord` from `ORCHARD_CUES`
    - Wait for all three bell captions; assert each contains the bell's `pitchWord`
    - _Requirements: ORCH-11 (AC-16)_

  - [ ] 7.8 Add test (i): AC-17 — keys 4–6 inert during input
    - Advance to Round 1 input step
    - Record the current `textContent` of `#aria-live-announcer`
    - Press Digit4, Digit5, Digit6 in sequence; wait 100 ms after each
    - Assert the live-region `textContent` is unchanged after each keypress
    - Assert `#choices-container` still contains only the three bell-strike buttons and the replay button (no extra choices rendered)
    - _Requirements: ORCH-04 (AC-17)_

  - [ ] 7.9 Add test (j): AC-18 — single live-region update on final bell
    - Advance to Round 1 input step
    - Install a `MutationObserver` on `#aria-live-announcer` recording non-empty values only
    - Strike the first two bells (Digit1, Digit3) and confirm the observer has collected 2 non-empty values (one per strike)
    - Clear the collector; strike the third bell (Digit2); wait 500 ms
    - Assert exactly one new non-empty value was collected after the third strike
    - Assert that value contains `'3 of 3'` and either `'correct'` or `'incorrect'`
    - _Requirements: ORCH-13 (AC-18)_

- [ ] 8. Final checkpoint — full test suite passes
  - Ensure all Vitest tests (unit, property, and Playwright) pass. Ask the user if any test requires investigation.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP.
- Task 1 is designed so the existing unit tests in `bone-orchard.test.ts` **fail** after the `game.ts` changes but are immediately fixed by Task 2 — do not save `game.ts` changes without also updating the test file in the same session, or run them together.
- The debug choice IDs (`round1_success`, `round1_retry`, etc.) are removed from the step `choices` arrays in Task 1.4 but `main.ts`'s `handleStrikeInput` still calls `stateMachine.selectChoice('round1_success')` directly by ID. This is intentional and documented in the JSDoc added in 1.4.
- Each task references specific requirements for traceability.
- Checkpoints ensure tests stay green at two natural boundaries: after the data-model cleanup (Tasks 1–2) and after the runtime changes (Tasks 4–5).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4"] },
    { "id": 2, "tasks": ["2.5", "2.6", "2.7"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3"] },
    { "id": 4, "tasks": ["4.4", "4.5", "4.6", "4.7", "4.8"] },
    { "id": 5, "tasks": ["5.1", "5.2", "5.3"] },
    { "id": 6, "tasks": ["7.1", "7.2", "7.3", "7.4", "7.5"] },
    { "id": 7, "tasks": ["7.6", "7.7", "7.8", "7.9"] }
  ]
}
```
