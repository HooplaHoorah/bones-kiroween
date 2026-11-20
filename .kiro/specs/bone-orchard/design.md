# Design Document — Bone Orchard Feature Update

## Overview

This document describes the incremental changes required to bring the existing Bone Orchard app into full conformance with the requirements in `requirements.md`. The app already runs; the changes are surgical additions and fixes to `main.ts`, `game.ts`, and the test files. No new files are created and the BONES Engine package is not modified.

**Changes in scope:**

1. Assist Mode — a new module-level toggle controlling pitch-name exposure
2. Pitch-name suppression — overhauling what `playPatternCues` and `handleStrikeInput` write to the live region, captions, and event log depending on Assist state
3. Input prompt wording — standardised announcement when entering input mode
4. Replay button rename — "Hear the bells again (R)"
5. Debug-choice removal — hidden game-logic choices stripped from rendered UI and keyboard handler
6. Merged final-bell announcement — single live-region update combining bell position, result, and next action
7. Announcement suppression flag — prevents the state machine's own step announcement from doubling the live region after a merged update
8. `game.ts` text cleanup — removing "or press 2 to replay" and pitch names from `spokenCue`/`description` fields in playback steps
9. Test updates — `bone-orchard.test.ts` and `spike.playwright.test.ts` aligned with new behaviour

---

## Architecture

The app's overall structure is unchanged. All changes live within the two entry-point modules (`main.ts`, `game.ts`) and the test suite.

```
┌─────────────────────────────────────────────────────────┐
│  main.ts                                                │
│                                                         │
│  assistMode: boolean  ◄── key A toggles                 │
│       │                                                 │
│       ├──► playPatternCues(assistMode)                  │
│       │       caption / log / live-region differ        │
│       │       based on assistMode flag                  │
│       │                                                 │
│       ├──► handleStrikeInput(cueId, assistMode)         │
│       │       merged final-bell announcement            │
│       │       uses assistMode to include/exclude pitch  │
│       │                                                 │
│       └──► renderInputMode(assistMode)                  │
│               button labels include/exclude pitch       │
│                                                         │
│  skipNextAnnouncement: boolean                          │
│       └──► handleAnnouncement() checks & clears flag    │
└─────────────────────────────────────────────────────────┘
         │  selectChoice()
         ▼
┌─────────────────────────────────────────────────────────┐
│  BonesStateMachine (unchanged)                          │
│  game.ts steps (spokenCue / description cleaned up)     │
└─────────────────────────────────────────────────────────┘
```

### Assist-mode data flow

```
keydown 'a'
    │
    ▼
assistMode = !assistMode
    │
    ├─ announce "Assist on: bell names will be spoken and shown"
    │       OR "Assist off"
    │
    ├─ passed to playPatternCues(assistMode)
    │       Assist ON  → caption "Low Bell (low)", log "CUE 1/3: Low Bell (low)"
    │       Assist OFF → caption "Bell 1 of 3", log "Bell 1 of 3 rang."
    │       live region once at start: "Round N: listen to N bells."
    │
    ├─ passed to handleStrikeInput(cueId, assistMode)
    │       Assist ON  → merged label uses pitch: "Middle bell, 3 of 3. …"
    │       Assist OFF → merged label uses position: "Bell 3 of 3. …"
    │
    └─ passed to renderInputMode(assistMode)
            Assist ON  → "Strike Low Bell (low) [1]"
            Assist OFF → "Strike Bell 1 [1]"
```

---

## Components and Interfaces

### `main.ts` — new and modified symbols

| Symbol | Type | Description |
|---|---|---|
| `assistMode` | `let boolean` | Module-level flag, default `false`. Toggled by key A. |
| `skipNextAnnouncement` | `let boolean` | Module-level flag, default `false`. Set before a merged-announcement `selectChoice` call; cleared in `handleAnnouncement`. |
| `playPatternCues(assistMode)` | signature change | Accepts `assistMode: boolean`. Behaviour detailed below. |
| `handleStrikeInput(cueId, assistMode)` | signature change | Accepts `assistMode: boolean`. Builds merged final-bell string. |
| `renderInputMode(assistMode)` | signature change | Accepts `assistMode: boolean`. Labels differ by mode. |
| `handleAnnouncement(a)` | modified | Checks `skipNextAnnouncement`; if true, clears it and returns without updating live region. |

### `game.ts` — text-only changes

No new types or functions. Changes are confined to string values in step definitions:

- Remove `"or press 2 to replay"` from all `spokenCue` and `description` fields in playback steps.
- Remove explicit pitch-sequence text (`"low, high, middle"` etc.) from `spokenCue` fields in playback steps — presentation is now `main.ts`'s responsibility.
- Remove internal debug choice entries (`round1_success`, `round1_retry`, `replay_pattern_help`, etc.) from the `choices` arrays of input steps. The state machine still accepts these choice IDs via `selectChoice()` because they remain registered in other steps, but they will not appear in any rendered list.

> **Note:** The choice IDs `round1_success`, `round1_retry`, and `replay_pattern_help` (and their Round 2/3 equivalents) can be removed entirely from the input step `choices` arrays. `handleStrikeInput` calls `stateMachine.selectChoice('round1_success')` etc. directly by ID; the step definition does not need to list a choice for `selectChoice` to work — it looks up the target step directly.

---

## Data Models

No new data models. The existing `OrchardEvidence` interface is unchanged. `assistMode` and `skipNextAnnouncement` are plain `let` module variables in `main.ts`, not part of engine state.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Pattern determinism

*For any* round number, the pattern returned by `ROUND_PATTERNS[round]` is always the same value regardless of how many times it is accessed.

**Validates: Requirements 1.2, 2.5**

### Property 2: Semantic sequence comparison

*For any* player-submitted sequence and expected pattern (arrays of cue ID strings), the match result equals `playerSeq.every((v, i) => v === expected[i])` — no other factors influence the result.

**Validates: Requirements 1.5, 2.6**

### Property 3: Correct attempt advances, incorrect attempt offers recoverable retry

*For any* round, if the submitted sequence equals the expected pattern, the state machine transitions to the success step for that round; if it does not equal the pattern, the state machine transitions to the retry step and that step exposes a choice that leads back to playback.

**Validates: Requirements 1.5, 1.7, 2.7**

### Property 4: Replay preserves evidence

*For any* number of replay selections (1 or more), the game evidence fields `currentRound` and `expectedPattern` remain equal to their values before the first replay.

**Validates: Requirements 1.7, 2.8**

### Property 5: Exactly one announcement per state transition

*For any* `selectChoice` call that changes game state (intro → playback, playback → input, input → success, input → retry, retry → playback, success → next playback, final → victory), the announcer subscriber fires exactly once with non-empty text.

**Validates: Requirements 1.8, 2.11**

### Property 6: Pitch-name suppression when Assist is OFF

*For any* round's playback sequence with Assist OFF, the live-region text at every update during that playback and the caption text for each bell must not contain any of the strings `"low"`, `"middle"`, or `"high"` as standalone pitch identifiers.

**Validates: Requirements 1.12, 2.15**

### Property 7: Pitch names present when Assist is ON

*For any* bell played during playback with Assist ON, the caption text for that bell must contain the bell's `pitchWord` value.

**Validates: Requirements 1.11, 2.16**

### Property 8: Merged final-bell produces exactly one live-region update

*For any* round and any final bell strike (correct or incorrect), there is exactly one non-empty live-region DOM mutation after the strike, and that mutation's text contains both the bell position (`"N of N"`) and the result keyword (`"correct"` or `"incorrect"` or `"Ritual complete"`).

**Validates: Requirements 1.13, 2.18**

### Property 9: Forbidden phrases absent from all player-facing text

*For any* game state reachable from the intro, no button label text and no live-region text contains the strings `"or press 2 to replay"`, `"Pattern verified"`, `"Pattern mismatch retry"`, or `"Replay expected pattern"`.

**Validates: Requirements 1.7, 1.12, 2.19**

---

## Merged-Announcement Format Table

The merged string is built in `handleStrikeInput` immediately when `playerSequence.length === pattern.length`, before the 400 ms `setTimeout`.

| Condition | Assist OFF | Assist ON |
|---|---|---|
| Correct, not last round | `Bell N of N. Pattern correct! <narrative>. Press 1 to begin Round R.` | `<Pitch> bell, N of N. Pattern correct! <narrative>. Press 1 to begin Round R.` |
| Correct, final round | `Bell N of N. Ritual complete! <narrative>. You have mastered the Bone Orchard.` | `<Pitch> bell, N of N. Ritual complete! <narrative>. You have mastered the Bone Orchard.` |
| Incorrect | `Bell N of N. Pattern incorrect. Listen again. Press 1 to hear Round R.` | `<Pitch> bell, N of N. Pattern incorrect. Listen again. Press 1 to hear Round R.` |

Where:
- `N` = `playerSequence.length` (after push, before reset) = pattern length
- `R` = round number for the retry/next-round prompt
- `<Pitch>` = `cue.pitchWord` with first letter capitalised (e.g., `"Middle"`)
- `<narrative>` = the flavour text already present in the success step's `spokenCue` (e.g., `"The first headstone awakens with azure flame"`)

The `skipNextAnnouncement` flag is set to `true` immediately before calling `stateMachine.selectChoice()` inside the `setTimeout`. `handleAnnouncement` checks this flag first; if true it clears the flag and returns without touching the live region.

---

## Interaction Sequence: Final Bell (correct, Assist OFF, Round 1)

```
keydown '2' (3rd bell of 3)
    │
    ▼
handleStrikeInput('bell_mid', false)
    │
    ├── audio.playCue('bell_mid')
    ├── playerSequence.push('bell_mid')   // now length 3
    ├── build merged string:
    │     "Bell 3 of 3. Pattern correct! The first headstone awakens with azure flame. Press 1 to begin Round 2."
    ├── updateLiveAnnouncer(mergedString)  ← single live-region update
    ├── captionDisplay.textContent = "Bell 3 of 3"
    ├── appendLog("Bell 3 of 3 rang.", 'cue')
    ├── playerSequence = []
    └── setTimeout(400ms):
            skipNextAnnouncement = true
            stateMachine.selectChoice('round1_success')
                │
                ▼
            handleAnnouncement(a)
                │
                ├── skipNextAnnouncement is true → clear flag, return
                └── (live region NOT updated a second time)
```

---

## Error Handling

**Key handler for keys 4–6 during input phase:** The existing `keydown` capture handler checks for keys `'4'`/`'5'`/`'6'`/`Digit4`/`Digit5`/`Digit6` during `round*_input` steps. When matched: call `e.preventDefault()` and `e.stopImmediatePropagation()`. Do not call `updateLiveAnnouncer`, `appendLog`, or any state machine method. The live region remains unchanged.

**Interrupted replay:** `playPatternCues` already calls `scheduler.cancel()` at the top. This behaviour is preserved; `assistMode` is captured at the moment `playPatternCues` is called, so a mid-sequence Assist toggle takes effect on the next replay, not mid-sequence.

**`skipNextAnnouncement` stale state:** If a merged announcement is built but the state machine call in the `setTimeout` never fires (e.g., restart between the push and the timeout), `skipNextAnnouncement` remains `true`. `handleAnnouncement` will clear it on the very next announcement, suppressing one announcement. This is acceptable; the restart path calls `scheduler.cancel()` and `stateMachine.restart()` which triggers `handleAnnouncement` for the intro step — that suppressed intro announcement is then followed immediately by a correct re-announcement from `startGame`'s `stateMachine.start()`.

---

## Testing Strategy

### Unit tests (`bone-orchard.test.ts` — Vitest)

**Tests to update:**

- `'progresses to round 1 playback and presents the expected sequence'`: remove assertion `expect(sm.getCurrentStep().spokenCue).toContain('low, high, middle')` — the spokenCue for playback steps no longer embeds the pitch sequence.
- `'completes Round 1 with azure flame and unlocks Round 2'`: no change needed (checks `'Pattern correct'` and `'azure flame'`, which remain).
- All other existing tests: no changes needed.

**Tests to add (fast-check property tests):**

- **Property 1 — Pattern determinism:** `fc.assert(fc.property(fc.integer({min:1,max:3}), round => deepEqual(ROUND_PATTERNS[round], ROUND_PATTERNS[round])))` — trivially true; also verify no call mutates the array.
- **Property 2 — Semantic comparison:** Generate two arbitrary `string[]` of equal length drawn from `['bell_low','bell_mid','bell_high']`; verify the match result equals element-wise equality.
- **Property 3 — Correct/incorrect transitions:** For each round, drive the state machine with the correct pattern → verify success step; with a deliberately wrong first element → verify retry step and recovery path.
- **Property 4 — Replay preserves evidence:** Generate an integer 1–5 as replay count; select replay N times; assert evidence unchanged.
- **Property 5 — Single announcement per transition:** Instrument subscriber; drive each transition; count emissions.
- **Assist-mode toggle round-trip:** Toggle assistMode on then off; assert the final value equals the initial value (idempotence pair).

### Playwright tests (`spike.playwright.test.ts`)

**Tests to update:**

- **Test (e)** `'Bone Orchard round 1 by keyboard'`: Remove the assertions that check for pitch words (`'low'`, `'high'`, `'middle'`) in `captionDisplay` and `liveAnnouncer` during the bell-strike sequence, since Assist is OFF by default. Update the input-mode announcement assertion from `'Enter the 3-bell sequence: low, high, middle'` to `'Enter the 3 bells. 1 low, 2 middle, 3 high.'`. Check that live region does NOT contain pitch words during the strikes.

- **Test (f)** (currently checks pitch words during Assist-OFF playback): Update to check that captions during playback read `'Bell 1 of 3'` etc. (not pitch names), that the live region reads `'Round 1: listen to 3 bells.'` once, and that turning on Assist (key A) then replaying does show pitch words. Update the Round-1-advance live-region assertion from `'Round 1 pattern: low, high, middle'` to the new `spokenCue` wording.

**New test blocks to add:**

- **(g) AC-15 — Assist OFF pitch suppression:** Start game, advance to Round 1 playback. Collect all live-region mutations during playback (MutationObserver). Assert none contain `'low'`, `'middle'`, or `'high'`.

- **(h) AC-16 — Assist ON pitch display:** Start game, press A (Assist on), advance to Round 1 playback. Assert each bell caption contains the expected pitch word.

- **(i) AC-17 — Keys 4–6 inert during input:** Advance to Round 1 input. Record live-region text. Press Digit4, Digit5, Digit6. Assert live region text is unchanged after each.

- **(j) AC-18 — Single live-region update on final bell:** Advance to Round 1 input. Install MutationObserver on live region (tracking non-empty values only). Strike all three bells. Wait 500 ms. Assert exactly one non-empty mutation occurred after the third strike, and its text contains `'3 of 3'` and either `'correct'` or `'incorrect'`.

**Property-based test configuration:** Use `fast-check` with `numRuns: 100` for all property tests. Tag each test with:

```
// Feature: bone-orchard, Property N: <property text>
```
