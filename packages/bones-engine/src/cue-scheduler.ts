import { SoundCue } from './types';

export interface CueSequenceItem {
  id: string;
  cue: SoundCue;
  text: string;
  spokenText?: string;
  durationMs?: number;
}

export class CueScheduler {
  private activeTimers: ReturnType<typeof setTimeout>[] = [];
  private playing = false;

  public playSequence(
    items: CueSequenceItem[],
    intervalMs: number,
    onItem: (item: CueSequenceItem, index: number) => void,
    onComplete?: () => void
  ): void {
    this.cancel();
    if (items.length === 0) {
      if (onComplete) onComplete();
      return;
    }

    this.playing = true;
    items.forEach((item, index) => {
      const timer = setTimeout(() => {
        if (!this.playing) return;
        onItem(item, index);
        if (index === items.length - 1) {
          this.playing = false;
          if (onComplete) onComplete();
        }
      }, index * intervalMs);
      this.activeTimers.push(timer);
    });
  }

  public cancel(): void {
    this.playing = false;
    for (const timer of this.activeTimers) {
      clearTimeout(timer);
    }
    this.activeTimers = [];
  }

  public isPlaying(): boolean {
    return this.playing;
  }
}
