export interface OrchardCue {
  id: string;
  name: string;
  keyLabel: string;
  keyNumber: number;
  freq: number;
}

export const ORCHARD_CUES: Record<string, OrchardCue> = {
  bell_low: {
    id: 'bell_low',
    name: 'Low Bell',
    keyLabel: '1',
    keyNumber: 1,
    freq: 220, // A3
  },
  bell_mid: {
    id: 'bell_mid',
    name: 'Mid Bell',
    keyLabel: '2',
    keyNumber: 2,
    freq: 330, // E4
  },
  bell_high: {
    id: 'bell_high',
    name: 'High Bell',
    keyLabel: '3',
    keyNumber: 3,
    freq: 440, // A4
  },
};

export const ROUND_1_PATTERN = ['bell_low', 'bell_high', 'bell_mid'];
