import { Announcement, AnnounceListener, SoundCue } from './types';
export declare class Announcer {
    private listeners;
    private history;
    private lastSpoken;
    constructor(initialListener?: AnnounceListener);
    subscribe(listener: AnnounceListener): () => void;
    announce(text: string, options?: {
        priority?: 'polite' | 'assertive';
        spokenText?: string;
        soundCue?: SoundCue;
    }): Announcement;
    getLastAnnouncement(): Announcement | null;
    repeatLast(): Announcement | null;
    getHistory(): readonly Announcement[];
    clear(): void;
}
