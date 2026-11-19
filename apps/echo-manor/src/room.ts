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
    spokenCue: 'The Cold Foyer. You wake on cold stone tiles. A key glints to your left.',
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
    title: 'Room 1 Escaped',
    description: 'The key slides into the lock and turns with a resonant click. The heavy door swings wide. You escaped the first room.',
    spokenCue: 'You escaped the first room.',
    soundCue: {
      id: 'cue_door_escape',
      name: 'Door Opened and Escaped',
      pan: 0,
      directionalText: 'center',
    },
    choices: [
      {
        id: 'enter_room2',
        label: 'Step through the open door into the Whispering Gallery',
        targetStepId: 'room2_intro',
      },
    ],
  },

  room2_intro: {
    id: 'room2_intro',
    title: 'Room 2: The Whispering Gallery',
    description: 'Faded portraits line an arched gallery. A barred iron gate blocks the far exit. A rusty latch clicks to your right, and a frayed rope dangles in the center.',
    spokenCue: 'You stand in the Whispering Gallery. A rusty latch clicks to your right.',
    soundCue: {
      id: 'cue_latch_click',
      name: 'Right Latch Click',
      pan: 0.9,
      directionalText: 'right',
    },
    choices: [
      {
        id: 'pull_rope',
        label: 'Pull the dangling center rope',
        targetStepId: 'room2_rope_trap',
      },
      {
        id: 'examine_latch',
        label: 'Reach right and lift the iron latch',
        targetStepId: 'room2_latch_solved',
      },
      {
        id: 'inspect_gate',
        label: 'Examine the barred iron gate ahead',
        targetStepId: 'room2_gate_inspected',
      },
    ],
  },

  room2_rope_trap: {
    id: 'room2_rope_trap',
    title: 'The Collapsed Archway',
    description: 'You pull the cord. A loud shudder echoes as loose stone collapses from the ceiling with a resounding crash! Dust stings your eyes. The center passage is blocked, but to your right the latch remains.',
    spokenCue: 'A stone archway collapses with a crash! Dust stings your eyes. To your right, the latch remains.',
    soundCue: {
      id: 'cue_collapse_crash',
      name: 'Stone Arch Collapse',
      pan: 0,
      directionalText: 'center',
    },
    choices: [
      {
        id: 'examine_latch',
        label: 'Reach right and lift the iron latch',
        targetStepId: 'room2_latch_solved',
      },
      {
        id: 'inspect_gate',
        label: 'Examine the barred iron gate ahead',
        targetStepId: 'room2_gate_inspected',
      },
    ],
  },

  room2_gate_inspected: {
    id: 'room2_gate_inspected',
    title: 'The Barred Iron Gate',
    description: 'Cold iron bars are anchored deep in the stone floor. Heavy counterweight cables run upward to a mechanical latch to your right.',
    spokenCue: 'The iron gate is barred tight. Its counterweight connects to the latch to your right.',
    soundCue: {
      id: 'cue_latch_click',
      name: 'Right Latch Click',
      pan: 0.9,
      directionalText: 'right',
    },
    choices: [
      {
        id: 'examine_latch',
        label: 'Reach right and lift the iron latch',
        targetStepId: 'room2_latch_solved',
      },
      {
        id: 'pull_rope',
        label: 'Pull the dangling center rope',
        targetStepId: 'room2_rope_trap',
      },
    ],
  },

  room2_latch_solved: {
    id: 'room2_latch_solved',
    title: 'Counterweight Released',
    description: 'You reach right and lift the heavy iron latch. Gears grind above and counterweights drop. The iron gate slowly ascends with a resonant clatter.',
    spokenCue: 'You release the latch to your right. The barred gate ascends.',
    soundCue: {
      id: 'cue_gate_creak',
      name: 'Gate Ascending',
      pan: 0.5,
      directionalText: 'right',
    },
    choices: [
      {
        id: 'pass_through_gate',
        label: 'Step through the archway into the moonlit courtyard',
        targetStepId: 'room2_escaped',
      },
    ],
  },

  room2_escaped: {
    id: 'room2_escaped',
    title: 'Courtyard: Freedom',
    description: 'Cold autumn wind fills your lungs as the iron gates screech shut behind you. Ahead, moonlit freedom awaits. You have escaped Echo Manor.',
    spokenCue: 'Cold autumn wind rushes in. You have escaped Echo Manor.',
    soundCue: {
      id: 'cue_manor_victory',
      name: 'Full Manor Escape Victory',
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
