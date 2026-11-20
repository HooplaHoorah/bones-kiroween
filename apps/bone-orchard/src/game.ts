import { Step, EngineConfig } from '@bones/engine';
import { ROUND_PATTERNS } from './cues';

export interface OrchardEvidence extends Record<string, unknown> {
  currentRound: number;
  playerInput: string[];
  expectedPattern: string[];
}

export function createBoneOrchardConfig(): EngineConfig<OrchardEvidence> {
  const steps: Record<string, Step<OrchardEvidence>> = {
    orchard_intro: {
      id: 'orchard_intro',
      title: 'The Whispering Cemetery',
      description:
        'Three ancient spirit bells hang from gnarled branches: Low Bell [1], Middle Bell [2], and High Bell [3]. Listen to their sequence, then reproduce it.',
      spokenCue:
        'Welcome to the Bone Orchard. Three spirit bells hang before you: low bell [1], middle bell [2], and high bell [3]. Press 1 to begin Round 1.',
      choices: [
        {
          id: 'start_round1',
          label: 'Listen to the Round 1 spirit bell pattern',
          targetStepId: 'round1_playback',
          evidenceProvided: {
            currentRound: 1,
            playerInput: [],
            expectedPattern: [...ROUND_PATTERNS[1]],
          },
        },
      ],
    },

    // ── ROUND 1 ──────────────────────────────────────────────────────────
    round1_playback: {
      id: 'round1_playback',
      title: 'Round 1: Spirit Pattern',
      description:
        'The bells resonate in sequence. Remember the order.',
      spokenCue:
        'Round 1: listen to 3 bells. Press 1 when ready to enter your sequence.',
      soundCue: {
        id: 'cue_pattern_round1',
        name: 'Round 1 Pattern (Low, High, Middle)',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'enter_pattern',
          label: 'Ready to enter the pattern',
          targetStepId: 'round1_input',
          evidenceProvided: {
            playerInput: [],
            expectedPattern: [...ROUND_PATTERNS[1]],
          },
        },
        {
          id: 'replay_sequence',
          label: 'Hear the bells again (R)',
          targetStepId: 'round1_playback',
        },
      ],
    },

    /**
     * Bell strike choices loop back to this step, accumulating player input.
     * handleStrikeInput() in main.ts evaluates the full sequence and then calls
     * selectChoice('round1_success') or selectChoice('round1_retry') once all
     * bells have been struck — both outcome choices must be listed here for
     * selectChoice() to resolve them.
     * replay_sequence is listed here so the R key and replay button in input mode
     * can transition back to round1_playback without going through round1_playback's
     * own choice list.
     */
    round1_input: {
      id: 'round1_input',
      title: 'Round 1: Enter Pattern',
      description:
        'Strike the bells in order using keys 1, 2, and 3. Press 1 for Low Bell, 2 for Middle Bell, 3 for High Bell.',
      spokenCue: 'Enter the 3 bells. 1 low, 2 middle, 3 high.',
      choices: [
        {
          id: 'strike_low',
          label: 'Strike Low Bell [1]',
          targetStepId: 'round1_input',
        },
        {
          id: 'strike_mid',
          label: 'Strike Middle Bell [2]',
          targetStepId: 'round1_input',
        },
        {
          id: 'strike_high',
          label: 'Strike High Bell [3]',
          targetStepId: 'round1_input',
        },
        {
          id: 'round1_success',
          label: 'Pattern correct',
          targetStepId: 'round1_success',
        },
        {
          id: 'round1_retry',
          label: 'Pattern incorrect',
          targetStepId: 'round1_retry',
        },
        {
          id: 'replay_sequence',
          label: 'Hear the bells again (R)',
          targetStepId: 'round1_playback',
        },
      ],
    },

    round1_retry: {
      id: 'round1_retry',
      title: 'Round 1: Pattern Mismatch',
      description:
        'The vibration dies away in dissonance. The headstones remain dormant. Listen closely and try again.',
      spokenCue:
        'Pattern incorrect. The spirits whisper to try again. Press 1 to hear the Round 1 pattern again.',
      soundCue: {
        id: 'cue_error_dissonance',
        name: 'Dissonant Error Tone',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'retry_playback',
          label: 'Listen to the pattern again',
          targetStepId: 'round1_playback',
          evidenceProvided: { playerInput: [] },
        },
      ],
    },

    round1_success: {
      id: 'round1_success',
      title: 'Round 1 Cleared: Azure Flame',
      description:
        'Harmony restores peace to the orchard. The first stone cross ignites with cold azure flame. Press 1 to begin Round 2.',
      spokenCue:
        'Pattern correct! The first headstone awakens with azure flame. Press 1 to begin Round 2.',
      soundCue: {
        id: 'cue_orchard_success',
        name: 'Ritual Harmonic Resolution',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'advance_round2',
          label: 'Begin Round 2 (4-bell pattern)',
          targetStepId: 'round2_playback',
          evidenceProvided: {
            currentRound: 2,
            playerInput: [],
            expectedPattern: [...ROUND_PATTERNS[2]],
          },
        },
      ],
    },

    // ── ROUND 2 ──────────────────────────────────────────────────────────
    round2_playback: {
      id: 'round2_playback',
      title: 'Round 2: The Whispering Choir',
      description:
        'Four bells chime in resonant harmony. Remember the sequence.',
      spokenCue:
        'Round 2: listen to 4 bells. Press 1 when ready to enter your sequence.',
      soundCue: {
        id: 'cue_pattern_round2',
        name: 'Round 2 Pattern (Middle, Low, High, Middle)',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'enter_pattern2',
          label: 'Ready to enter the pattern',
          targetStepId: 'round2_input',
          evidenceProvided: {
            playerInput: [],
            expectedPattern: [...ROUND_PATTERNS[2]],
          },
        },
        {
          id: 'replay_sequence2',
          label: 'Hear the bells again (R)',
          targetStepId: 'round2_playback',
        },
      ],
    },

    /**
     * Bell strike choices loop back to this step, accumulating player input.
     * handleStrikeInput() in main.ts evaluates the full sequence and then calls
     * selectChoice('round2_success') or selectChoice('round2_retry') once all
     * bells have been struck — both outcome choices must be listed here for
     * selectChoice() to resolve them.
     * replay_sequence2 is listed here so the R key and replay button in input mode
     * can transition back to round2_playback.
     */
    round2_input: {
      id: 'round2_input',
      title: 'Round 2: Enter Pattern',
      description:
        'Strike the 4 bells in order using keys 1, 2, and 3. Press 1 for Low Bell, 2 for Middle Bell, 3 for High Bell.',
      spokenCue: 'Enter the 4 bells. 1 low, 2 middle, 3 high.',
      choices: [
        {
          id: 'strike_low',
          label: 'Strike Low Bell [1]',
          targetStepId: 'round2_input',
        },
        {
          id: 'strike_mid',
          label: 'Strike Middle Bell [2]',
          targetStepId: 'round2_input',
        },
        {
          id: 'strike_high',
          label: 'Strike High Bell [3]',
          targetStepId: 'round2_input',
        },
        {
          id: 'round2_success',
          label: 'Pattern correct',
          targetStepId: 'round2_success',
        },
        {
          id: 'round2_retry',
          label: 'Pattern incorrect',
          targetStepId: 'round2_retry',
        },
        {
          id: 'replay_sequence2',
          label: 'Hear the bells again (R)',
          targetStepId: 'round2_playback',
        },
      ],
    },

    round2_retry: {
      id: 'round2_retry',
      title: 'Round 2: Pattern Mismatch',
      description:
        'The bells clang out of harmony. The second cross remains dark. Listen closely and try again.',
      spokenCue:
        'Pattern incorrect. Listen closely to the 4-bell sequence and try again. Press 1 to hear the pattern.',
      soundCue: {
        id: 'cue_error_dissonance',
        name: 'Dissonant Error Tone',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'retry_playback2',
          label: 'Listen to Round 2 pattern again',
          targetStepId: 'round2_playback',
          evidenceProvided: { playerInput: [] },
        },
      ],
    },

    round2_success: {
      id: 'round2_success',
      title: 'Round 2 Cleared: Ethereal Flame Spreads',
      description:
        'Azure light expands across the graveyard. Two stone crosses glow with radiant warmth. Press 1 to begin the final ritual.',
      spokenCue:
        'Pattern correct! Azure flame spreads across the headstones. Press 1 to begin the final ritual.',
      soundCue: {
        id: 'cue_orchard_success',
        name: 'Ritual Harmonic Resolution',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'advance_round3',
          label: 'Begin Round 3 (5-bell final pattern)',
          targetStepId: 'round3_playback',
          evidenceProvided: {
            currentRound: 3,
            playerInput: [],
            expectedPattern: [...ROUND_PATTERNS[3]],
          },
        },
      ],
    },

    // ── ROUND 3 ──────────────────────────────────────────────────────────
    round3_playback: {
      id: 'round3_playback',
      title: 'Round 3: The Grand Ritual',
      description:
        'Five bells chime across the misty orchard. Remember the sequence.',
      spokenCue:
        'Round 3: listen to 5 bells. Press 1 when ready to enter your sequence.',
      soundCue: {
        id: 'cue_pattern_round3',
        name: 'Round 3 Pattern (High, Middle, Low, Middle, High)',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'enter_pattern3',
          label: 'Ready to enter the final pattern',
          targetStepId: 'round3_input',
          evidenceProvided: {
            playerInput: [],
            expectedPattern: [...ROUND_PATTERNS[3]],
          },
        },
        {
          id: 'replay_sequence3',
          label: 'Hear the bells again (R)',
          targetStepId: 'round3_playback',
        },
      ],
    },

    /**
     * Bell strike choices loop back to this step, accumulating player input.
     * handleStrikeInput() in main.ts evaluates the full sequence and then calls
     * selectChoice('round3_success') or selectChoice('round3_retry') once all
     * bells have been struck — both outcome choices must be listed here for
     * selectChoice() to resolve them.
     * replay_sequence3 is listed here so the R key and replay button in input mode
     * can transition back to round3_playback.
     */
    round3_input: {
      id: 'round3_input',
      title: 'Round 3: Enter Pattern',
      description:
        'Strike the 5 bells in order using keys 1, 2, and 3. Press 1 for Low Bell, 2 for Middle Bell, 3 for High Bell.',
      spokenCue: 'Enter the 5 bells. 1 low, 2 middle, 3 high.',
      choices: [
        {
          id: 'strike_low',
          label: 'Strike Low Bell [1]',
          targetStepId: 'round3_input',
        },
        {
          id: 'strike_mid',
          label: 'Strike Middle Bell [2]',
          targetStepId: 'round3_input',
        },
        {
          id: 'strike_high',
          label: 'Strike High Bell [3]',
          targetStepId: 'round3_input',
        },
        {
          id: 'round3_success',
          label: 'Pattern correct',
          targetStepId: 'orchard_victory',
        },
        {
          id: 'round3_retry',
          label: 'Pattern incorrect',
          targetStepId: 'round3_retry',
        },
        {
          id: 'replay_sequence3',
          label: 'Hear the bells again (R)',
          targetStepId: 'round3_playback',
        },
      ],
    },

    round3_retry: {
      id: 'round3_retry',
      title: 'Round 3: Pattern Mismatch',
      description:
        'The bells falter and fall silent. The final cross flickers. Listen closely to the 5-bell sequence and try again.',
      spokenCue:
        'Pattern incorrect. The spirits whisper patience. Listen to the 5-bell sequence and try again. Press 1 to hear the pattern.',
      soundCue: {
        id: 'cue_error_dissonance',
        name: 'Dissonant Error Tone',
        pan: 0,
        directionalText: 'center',
      },
      choices: [
        {
          id: 'retry_playback3',
          label: 'Listen to Round 3 pattern again',
          targetStepId: 'round3_playback',
          evidenceProvided: { playerInput: [] },
        },
      ],
    },

    orchard_victory: {
      id: 'orchard_victory',
      title: 'Ritual Complete: All Headstones Awakened',
      description:
        'Pure celestial harmony fills the air. Every stone cross in the orchard ignites with brilliant azure flame. The spirits are at peace. You have mastered all three rounds of the Bone Orchard.',
      spokenCue:
        'Ritual complete! All headstones ignite with azure flame. You have mastered the Bone Orchard.',
      soundCue: {
        id: 'cue_orchard_victory',
        name: 'Grand Ritual Azure Victory',
        pan: 0,
        directionalText: 'center',
      },
      isTerminal: true,
      outcomeType: 'victory',
      choices: [
        {
          id: 'restart_game',
          label: 'Restart Bone Orchard',
          targetStepId: 'orchard_intro',
          evidenceProvided: {
            currentRound: 1,
            playerInput: [],
            expectedPattern: [...ROUND_PATTERNS[1]],
          },
        },
      ],
    },
  };

  return {
    initialStepId: 'orchard_intro',
    steps,
    initialEvidence: {
      currentRound: 1,
      playerInput: [],
      expectedPattern: [...ROUND_PATTERNS[1]],
    },
  };
}
