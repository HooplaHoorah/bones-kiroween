import { Announcement, AnnounceListener, SoundCue } from './types';

export class Announcer {
  private listeners: Set<AnnounceListener> = new Set();
  private history: Announcement[] = [];
  private lastSpoken: string = '';

  constructor(initialListener?: AnnounceListener) {
    if (initialListener) {
      this.subscribe(initialListener);
    }
  }

  public subscribe(listener: AnnounceListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public announce(
    text: string,
    options: {
      priority?: 'polite' | 'assertive';
      spokenText?: string;
      soundCue?: SoundCue;
    } = {}
  ): Announcement {
    const announcement: Announcement = {
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      priority: options.priority || 'polite',
      spokenText: options.spokenText || text,
      soundCue: options.soundCue,
      timestamp: Date.now(),
    };

    this.lastSpoken = announcement.spokenText || announcement.text;
    this.history.push(announcement);

    for (const listener of this.listeners) {
      try {
        listener(announcement);
      } catch (err) {
        console.error('Error in announcement listener:', err);
      }
    }

    return announcement;
  }

  public repeatLast(): Announcement | null {
    if (!this.lastSpoken) return null;
    return this.announce(this.lastSpoken, { priority: 'assertive' });
  }

  public getHistory(): readonly Announcement[] {
    return this.history;
  }

  public clear(): void {
    this.history = [];
    this.lastSpoken = '';
  }
}
