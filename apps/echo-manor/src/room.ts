import { Step, EngineConfig } from '@bones/engine';

export interface EchoManorEvidence extends Record<string, unknown> {
  hasKey: boolean;
  doorInspected: boolean;
}

export const echoManorSpikeSteps: Record<string, Step<EchoManorEvidence>> = {
  room1_intro: {
    id: 'room1_intro',
    title: 'The Cold Foyer',
    description: 'You wake on cold stone tiles. The air smells of damp moss and old velvet. A heavy oak door stands locked before you. A key glints to your left.',
    spokenCue: 'You wake on cold stone tiles. A key glints to your left.',
    soundCue: {
      id: 'cue_key_glint',
      name: 'Key Glint',
      pan: -0.9,
      directionalText: 'left',
    },
    choices: [
      {
        id: 'try_door_locked',
        label: 'Try to open the oak door',
        targetStepId: 'room1_locked_door',
      },
      {
        id: 'pickup_key',
        label: 'Pick up the key to your left',
        targetStepId: 'room1_key_taken',
        evidenceProvided: { hasKey: true },
      },
    ],
  },

  room1_locked_door: {
    id: 'room1_locked_door',
    title: 'The Locked Oak Door',
    description: 'You rattle the heavy brass handle, but the door is locked tight. To your left, the silver key continues to glint.',
    spokenCue: 'The door is locked tight. A key glints to your left.',
    soundCue: {
      id: 'cue_key_glint',
      name: 'Key Glint',
      pan: -0.9,
      directionalText: 'left',
    },
    choices: [
      {
        id: 'pickup_key',
        label: 'Pick up the key to your left',
        targetStepId: 'room1_key_taken',
        evidenceProvided: { hasKey: true },
      },
    ],
  },

  room1_key_taken: {
    id: 'room1_key_taken',
    title: 'Key Acquired',
    description: 'You reach down to your left and grasp the cold silver key. Ahead stands the locked oak door.',
    spokenCue: 'Key acquired. A heavy wooden door stands before you.',
    soundCue: {
      id: 'cue_key_pickup',
      name: 'Key Pickup',
      pan: 0,
      directionalText: 'center',
    },
    choices: [
      {
        id: 'open_door_with_key',
        label: 'Insert the key and open the door',
        targetStepId: 'room1_escaped',
        evidenceRequired: { hasKey: true },
      },
    ],
  },

  room1_escaped: {
    id: 'room1_escaped',
    title: 'Room Escaped',
    description: 'The key slides into the lock and turns with a resonant click. The heavy door swings wide. You escaped the first room.',
    spokenCue: 'You escaped the first room.',
    soundCue: {
      id: 'cue_door_escape',
      name: 'Door Opened and Escaped',
      pan: 0,
      directionalText: 'center',
    },
    isTerminal: true,
    outcomeType: 'victory',
    choices: [
      {
        id: 'restart_game',
        label: 'Restart experience',
        targetStepId: 'room1_intro',
        evidenceProvided: { hasKey: false, doorInspected: false },
      },
    ],
  },
};

export function createEchoManorSpikeConfig(): EngineConfig<EchoManorEvidence> {
  return {
    initialStepId: 'room1_intro',
    steps: echoManorSpikeSteps,
    initialEvidence: {
      hasKey: false,
      doorInspected: false,
    },
  };
}
