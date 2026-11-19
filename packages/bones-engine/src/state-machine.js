import { Announcer } from './announcer';
export class BonesStateMachine {
    config;
    steps;
    currentStepId;
    evidence;
    inventory;
    status = 'idle';
    announcer;
    activeTimerId = null;
    transitionCount = 0;
    constructor(config, announcer) {
        this.config = config;
        this.steps = config.steps;
        this.currentStepId = config.initialStepId;
        this.evidence = { ...(config.initialEvidence || {}) };
        this.inventory = new Set(config.initialInventory || []);
        this.announcer = announcer || new Announcer(config.onAnnounce);
        if (config.onAnnounce && !announcer) {
            this.announcer.subscribe(config.onAnnounce);
        }
    }
    restart() {
        this.clearTimer();
        this.currentStepId = this.config.initialStepId;
        this.evidence = { ...(this.config.initialEvidence || {}) };
        this.inventory = new Set(this.config.initialInventory || []);
        this.status = 'playing';
        this.transitionCount = 0;
        this.emitCurrentStepAnnouncement();
    }
    start() {
        if (this.status === 'playing')
            return;
        this.status = 'playing';
        this.emitCurrentStepAnnouncement();
    }
    getCurrentStep() {
        const step = this.steps[this.currentStepId];
        if (!step) {
            throw new Error(`Step not found: ${this.currentStepId}`);
        }
        return step;
    }
    getEvidence() {
        return this.evidence;
    }
    getInventory() {
        return Array.from(this.inventory);
    }
    hasItem(itemId) {
        return this.inventory.has(itemId);
    }
    addItem(itemId) {
        this.inventory.add(itemId);
    }
    removeItem(itemId) {
        this.inventory.delete(itemId);
    }
    getStatus() {
        return this.status;
    }
    getAnnouncer() {
        return this.announcer;
    }
    getTransitionCount() {
        return this.transitionCount;
    }
    getAvailableChoices() {
        const step = this.getCurrentStep();
        return step.choices.filter((choice) => this.isChoiceAvailable(choice));
    }
    isChoiceAvailable(choice) {
        if (choice.evidenceRequired) {
            for (const [key, val] of Object.entries(choice.evidenceRequired)) {
                if (this.evidence[key] !== val) {
                    return false;
                }
            }
        }
        if (choice.itemsRequired) {
            for (const item of choice.itemsRequired) {
                if (!this.inventory.has(item)) {
                    return false;
                }
            }
        }
        return true;
    }
    selectChoice(choiceId) {
        if (this.status !== 'playing')
            return false;
        const currentStep = this.getCurrentStep();
        const choice = currentStep.choices.find((c) => c.id === choiceId);
        if (!choice) {
            this.announcer.announce('Invalid choice selected.', { priority: 'assertive' });
            return false;
        }
        if (!this.isChoiceAvailable(choice)) {
            const reason = choice.disabledReason || 'That action is not available right now.';
            this.announcer.announce(reason, { priority: 'assertive' });
            return false;
        }
        // Apply evidence modification
        if (choice.evidenceProvided) {
            this.evidence = {
                ...this.evidence,
                ...choice.evidenceProvided,
            };
        }
        // Apply inventory modification
        if (choice.itemsProvided) {
            for (const item of choice.itemsProvided) {
                this.inventory.add(item);
            }
        }
        if (choice.itemsConsumed) {
            for (const item of choice.itemsConsumed) {
                this.inventory.delete(item);
            }
        }
        this.clearTimer();
        this.transitionCount++;
        this.currentStepId = choice.targetStepId;
        const nextStep = this.getCurrentStep();
        if (nextStep.isTerminal) {
            this.status = 'completed';
        }
        this.emitCurrentStepAnnouncement();
        return true;
    }
    replay(choiceIds) {
        this.restart();
        for (const id of choiceIds) {
            const ok = this.selectChoice(id);
            if (!ok)
                return false;
        }
        return true;
    }
    selectChoiceByIndex(index) {
        const choices = this.getAvailableChoices();
        if (index >= 0 && index < choices.length) {
            return this.selectChoice(choices[index].id);
        }
        this.announcer.announce(`Option ${index + 1} is not available.`, { priority: 'assertive' });
        return false;
    }
    repeatLast() {
        return this.announcer.repeatLast();
    }
    lookAround() {
        const step = this.getCurrentStep();
        const availableChoices = this.getAvailableChoices();
        const choicesText = availableChoices.map((c, i) => `Press ${i + 1} to ${c.label}`).join('. ');
        const fullText = choicesText ? `${step.description} Available choices: ${choicesText}` : step.description;
        return this.announcer.announce(fullText, {
            priority: 'polite',
            spokenText: fullText,
            soundCue: step.soundCue,
        });
    }
    togglePause() {
        if (this.status === 'playing') {
            this.status = 'paused';
            this.clearTimer();
            this.announcer.announce('Game paused.', { priority: 'assertive' });
            return true;
        }
        else if (this.status === 'paused') {
            this.status = 'playing';
            this.announcer.announce('Game resumed.', { priority: 'assertive' });
            this.startTimerIfNeeded();
            return true;
        }
        return false;
    }
    emitCurrentStepAnnouncement() {
        const step = this.getCurrentStep();
        const availableChoices = this.getAvailableChoices();
        const choicesText = availableChoices.map((c, i) => `Press ${i + 1} to ${c.label}`).join('. ');
        const fullText = choicesText ? `${step.description} ${choicesText}` : step.description;
        this.announcer.announce(fullText, {
            priority: 'polite',
            spokenText: step.spokenCue || fullText,
            soundCue: step.soundCue,
        });
        this.startTimerIfNeeded();
    }
    startTimerIfNeeded() {
        const step = this.getCurrentStep();
        if (!step.timer || this.status !== 'playing')
            return;
        this.activeTimerId = setTimeout(() => {
            this.selectChoice(step.timer.timeoutStepId);
        }, step.timer.durationSeconds * 1000);
    }
    clearTimer() {
        if (this.activeTimerId) {
            clearTimeout(this.activeTimerId);
            this.activeTimerId = null;
        }
    }
}
