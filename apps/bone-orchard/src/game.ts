import { Step, EngineConfig } from '@bones/engine';
import { ROUND_1_PATTERN } from './cues';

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
        'Three ancient spirit bells hang from gnarled branches: Low Bell [1], Mid Bell [2], and High Bell [3]. Listen to their sequence, then reproduce it.',
      spokenCue:
        'Welcome to the Bone Orchard. Three spirit bells hang before you: Low Bell [1], Mid Bell [2], and High Bell [3]. Press 1 to begin Round 1.',
      choices: [
        {
          id: 'start_round1',
          label: 'Listen to the Round 1 spirit bell pattern',
          targetStepId: 'round1_playback',
          evidenceProvided: {
            currentRound: 1,
            playerInput: [],
            expectedPattern: [...ROUND_1_PATTERN],
          },
        },
      ],
    },

    round1_playback: {
      id: 'round1_playback',
      title: 'Round 1: Spirit Pattern',
      description:
        'The bells resonate in sequence: Low Bell [1], High Bell [3], Mid Bell [2]. Remember the sequence.',
      spokenCue:
        'Round 1 pattern: Low Bell, High Bell, Mid Bell. Press 1 when ready to enter your sequence, or press 2 to replay.',
      soundCue: {
        id: 'cue_pattern_round1',
        name: 'Round 1 Pattern (Low, High, Mid)',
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
          },
        },
        {
          id: 'replay_sequence',
          label: 'Replay the spirit bell pattern',
          targetStepId: 'round1_playback',
        },
      ],
    },

    round1_input: {
      id: 'round1_input',
      title: 'Round 1: Enter Pattern',
      description:
        'Strike the bells in order using keys 1, 2, and 3. Press 1 for Low Bell, 2 for Mid Bell, 3 for High Bell.',
      spokenCue: 'Enter the 3-bell sequence. Press 1 for Low, 2 for Mid, 3 for High.',
      choices: [
        {
          id: 'strike_low',
          label: 'Strike Low Bell [1]',
          targetStepId: 'round1_input',
        },
        {
          id: 'strike_mid',
          label: 'Strike Mid Bell [2]',
          targetStepId: 'round1_input',
        },
        {
          id: 'strike_high',
          label: 'Strike High Bell [3]',
          targetStepId: 'round1_input',
        },
        {
          id: 'round1_success',
          label: 'Pattern verified',
          targetStepId: 'round1_success',
        },
        {
          id: 'round1_retry',
          label: 'Pattern mismatch retry',
          targetStepId: 'round1_retry',
        },
        {
          id: 'replay_pattern_help',
          label: 'Replay the expected pattern',
          targetStepId: 'round1_playback',
        },
      ],
    },

    round1_retry: {
      id: 'round1_retry',
      title: 'Pattern Mismatch',
      description:
        'The vibration dies away in dissonance. The headstones remain dormant. Listen closely and try again.',
      spokenCue:
        'Pattern incorrect. The spirits whisper to try again. Press 1 to hear the pattern again.',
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
        'Harmony restores peace to the orchard. The first stone cross ignites with cold azure flame. You have solved the first ritual of the Bone Orchard.',
      spokenCue:
        'Pattern correct! The first headstone awakens with azure flame. Round 1 complete.',
      soundCue: {
        id: 'cue_orchard_success',
        name: 'Ritual Harmonic Resolution',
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
            expectedPattern: [...ROUND_1_PATTERN],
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
      expectedPattern: [...ROUND_1_PATTERN],
    },
  };
}
