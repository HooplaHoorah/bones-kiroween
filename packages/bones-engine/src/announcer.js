export class Announcer {
    listeners = new Set();
    history = [];
    lastSpoken = '';
    constructor(initialListener) {
        if (initialListener) {
            this.subscribe(initialListener);
        }
    }
    subscribe(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    announce(text, options = {}) {
        const announcement = {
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
            }
            catch (err) {
                console.error('Error in announcement listener:', err);
            }
        }
        return announcement;
    }
    getLastAnnouncement() {
        if (this.history.length === 0)
            return null;
        return this.history[this.history.length - 1];
    }
    repeatLast() {
        const last = this.getLastAnnouncement();
        if (!last)
            return null;
        return this.announce(last.text, {
            priority: 'assertive',
            spokenText: last.spokenText,
            soundCue: last.soundCue,
        });
    }
    getHistory() {
        return this.history;
    }
    clear() {
        this.history = [];
        this.lastSpoken = '';
    }
}
