import { SoundCue } from './types';
export interface CueSequenceItem {
    id: string;
    cue: SoundCue;
    text: string;
    spokenText?: string;
    durationMs?: number;
}
export declare class CueScheduler {
    private activeTimers;
    private playing;
    playSequence(items: CueSequenceItem[], intervalMs: number, onItem: (item: CueSequenceItem, index: number) => void, onComplete?: () => void): void;
    cancel(): void;
    isPlaying(): boolean;
}
