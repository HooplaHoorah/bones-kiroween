export interface OrchardCue {
  id: string;
  name: string;
  keyLabel: string;
  keyNumber: number;
  freq: number;
  pitchWord: 'low' | 'middle' | 'high';
}

export const ORCHARD_CUES: Record<string, OrchardCue> = {
  bell_low: {
    id: 'bell_low',
    name: 'Low Bell',
    keyLabel: '1',
    keyNumber: 1,
    freq: 220, // A3
    pitchWord: 'low',
  },
  bell_mid: {
    id: 'bell_mid',
    name: 'Middle Bell',
    keyLabel: '2',
    keyNumber: 2,
    freq: 330, // E4
    pitchWord: 'middle',
  },
  bell_high: {
    id: 'bell_high',
    name: 'High Bell',
    keyLabel: '3',
    keyNumber: 3,
    freq: 440, // A4
    pitchWord: 'high',
  },
};

export const ROUND_PATTERNS: Record<number, string[]> = {
  1: ['bell_low', 'bell_high', 'bell_mid'], // 3 bells: low, high, middle
  2: ['bell_mid', 'bell_low', 'bell_high', 'bell_mid'], // 4 bells: middle, low, high, middle
  3: ['bell_high', 'bell_mid', 'bell_low', 'bell_mid', 'bell_high'], // 5 bells: high, middle, low, middle, high
};

export const ROUND_1_PATTERN = ROUND_PATTERNS[1];
export const ROUND_2_PATTERN = ROUND_PATTERNS[2];
export const ROUND_3_PATTERN = ROUND_PATTERNS[3];
