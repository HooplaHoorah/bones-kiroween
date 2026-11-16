export class KeyboardInputRouter {
    sm;
    options;
    keyListener = null;
    constructor(sm, options = {}) {
        this.sm = sm;
        this.options = options;
    }
    attach(target = window) {
        if (this.keyListener)
            return;
        this.keyListener = (event) => {
            const e = event;
            const key = e.key.toLowerCase();
            // Number keys 1-9
            if (key >= '1' && key <= '9') {
                e.preventDefault();
                const index = parseInt(key, 10) - 1;
                this.sm.selectChoiceByIndex(index);
                return;
            }
            // Repeat last announcement (R)
            if (key === 'r') {
                e.preventDefault();
                this.sm.repeatLast();
                return;
            }
            // Pause / resume (P)
            if (key === 'p') {
                e.preventDefault();
                this.sm.togglePause();
                return;
            }
            // Mute / unmute audio (M)
            if (key === 'm') {
                e.preventDefault();
                if (this.options.onMute) {
                    this.options.onMute();
                }
                return;
            }
            // Restart game (X)
            if (key === 'x') {
                e.preventDefault();
                if (this.options.onRestart) {
                    this.options.onRestart();
                }
                else {
                    this.sm.restart();
                }
                return;
            }
            // Help (H)
            if (key === 'h') {
                e.preventDefault();
                if (this.options.onHelp) {
                    this.options.onHelp();
                }
                else {
                    this.sm.getAnnouncer().announce('Keyboard controls: Press numbers 1 through 9 to choose an action. Press R to repeat the last announcement. Press P to pause or resume.', { priority: 'assertive' });
                }
                return;
            }
            // Quit (Q)
            if (key === 'q') {
                e.preventDefault();
                if (this.options.onQuit) {
                    this.options.onQuit();
                }
                else {
                    this.sm.getAnnouncer().announce('Quit action pressed.', { priority: 'assertive' });
                }
                return;
            }
        };
        target.addEventListener('keydown', this.keyListener);
    }
    detach(target = window) {
        if (this.keyListener) {
            target.removeEventListener('keydown', this.keyListener);
            this.keyListener = null;
        }
    }
}
