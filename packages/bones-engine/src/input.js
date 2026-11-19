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
            const key = (e.key || '').toLowerCase();
            const code = e.code || '';
            const isKey = (char) => key === char.toLowerCase() || code === `Key${char.toUpperCase()}`;
            // Number keys 1-9 (handles key and code)
            let num = -1;
            if (key >= '1' && key <= '9') {
                num = parseInt(key, 10);
            }
            else if (code.startsWith('Digit') && code.length === 6) {
                num = parseInt(code.charAt(5), 10);
            }
            else if (code.startsWith('Numpad') && code.length === 7) {
                num = parseInt(code.charAt(6), 10);
            }
            if (num >= 1 && num <= 9) {
                e.preventDefault();
                this.sm.selectChoiceByIndex(num - 1);
                return;
            }
            // Look around (L)
            if (isKey('l')) {
                e.preventDefault();
                if (this.options.onLook) {
                    this.options.onLook();
                }
                else {
                    this.sm.lookAround();
                }
                return;
            }
            // Repeat last announcement (R)
            if (isKey('r')) {
                e.preventDefault();
                this.sm.repeatLast();
                return;
            }
            // Pause / resume (P)
            if (isKey('p')) {
                e.preventDefault();
                this.sm.togglePause();
                return;
            }
            // Mute / unmute audio (M)
            if (isKey('m')) {
                e.preventDefault();
                if (this.options.onMute) {
                    this.options.onMute();
                }
                return;
            }
            // Restart game (X)
            if (isKey('x')) {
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
            if (isKey('h')) {
                e.preventDefault();
                if (this.options.onHelp) {
                    this.options.onHelp();
                }
                else {
                    this.sm.getAnnouncer().announce('Keyboard controls: Press numbers 1 through 9 to choose an action. Press R to repeat the last announcement verbatim. Press L to look around and hear the room description and choices. Press M to mute audio cues. Press X to restart. Press P to pause or resume.', { priority: 'assertive' });
                }
                return;
            }
            // Quit (Q)
            if (isKey('q')) {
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
