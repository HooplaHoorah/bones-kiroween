export class CueScheduler {
    activeTimers = [];
    playing = false;
    playSequence(items, intervalMs, onItem, onComplete) {
        this.cancel();
        if (items.length === 0) {
            if (onComplete)
                onComplete();
            return;
        }
        this.playing = true;
        items.forEach((item, index) => {
            const timer = setTimeout(() => {
                if (!this.playing)
                    return;
                onItem(item, index);
                if (index === items.length - 1) {
                    this.playing = false;
                    if (onComplete)
                        onComplete();
                }
            }, index * intervalMs);
            this.activeTimers.push(timer);
        });
    }
    cancel() {
        this.playing = false;
        for (const timer of this.activeTimers) {
            clearTimeout(timer);
        }
        this.activeTimers = [];
    }
    isPlaying() {
        return this.playing;
    }
}
