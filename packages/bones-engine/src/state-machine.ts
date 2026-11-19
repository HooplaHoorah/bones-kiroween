import { Announcer } from './announcer';
import { EngineConfig, EngineStatus, Step, Choice, Announcement } from './types';

export class BonesStateMachine<TEvidence extends Record<string, unknown> = Record<string, unknown>> {
  private config: EngineConfig<TEvidence>;
  private steps: Record<string, Step<TEvidence>>;
  private currentStepId: string;
  private evidence: TEvidence;
  private status: EngineStatus = 'idle';
  private announcer: Announcer;
  private activeTimerId: ReturnType<typeof setTimeout> | null = null;
  private transitionCount: number = 0;

  constructor(config: EngineConfig<TEvidence>, announcer?: Announcer) {
    this.config = config;
    this.steps = config.steps;
    this.currentStepId = config.initialStepId;
    this.evidence = { ...(config.initialEvidence || {}) } as TEvidence;
    this.announcer = announcer || new Announcer(config.onAnnounce);

    if (config.onAnnounce && !announcer) {
      this.announcer.subscribe(config.onAnnounce);
    }
  }

  public restart(): void {
    this.clearTimer();
    this.currentStepId = this.config.initialStepId;
    this.evidence = { ...(this.config.initialEvidence || {}) } as TEvidence;
    this.status = 'playing';
    this.transitionCount++;
    this.emitCurrentStepAnnouncement();
  }

  public start(): void {
    if (this.status === 'playing') return;
    this.status = 'playing';
    this.emitCurrentStepAnnouncement();
  }

  public getCurrentStep(): Step<TEvidence> {
    const step = this.steps[this.currentStepId];
    if (!step) {
      throw new Error(`Step not found: ${this.currentStepId}`);
    }
    return step;
  }

  public getEvidence(): Readonly<TEvidence> {
    return this.evidence;
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public getAnnouncer(): Announcer {
    return this.announcer;
  }

  public getTransitionCount(): number {
    return this.transitionCount;
  }

  public getAvailableChoices(): Choice<TEvidence>[] {
    const step = this.getCurrentStep();
    return step.choices.filter((choice) => this.isChoiceAvailable(choice));
  }

  public isChoiceAvailable(choice: Choice<TEvidence>): boolean {
    if (!choice.evidenceRequired) return true;
    for (const [key, val] of Object.entries(choice.evidenceRequired)) {
      if ((this.evidence as Record<string, unknown>)[key] !== val) {
        return false;
      }
    }
    return true;
  }

  public selectChoice(choiceId: string): boolean {
    if (this.status !== 'playing') return false;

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

  public selectChoiceByIndex(index: number): boolean {
    const choices = this.getAvailableChoices();
    if (index >= 0 && index < choices.length) {
      return this.selectChoice(choices[index].id);
    }
    this.announcer.announce(`Option ${index + 1} is not available.`, { priority: 'assertive' });
    return false;
  }

  public repeatLast(): Announcement | null {
    return this.announcer.repeatLast();
  }

  public lookAround(): Announcement {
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

  public togglePause(): boolean {
    if (this.status === 'playing') {
      this.status = 'paused';
      this.clearTimer();
      this.announcer.announce('Game paused.', { priority: 'assertive' });
      return true;
    } else if (this.status === 'paused') {
      this.status = 'playing';
      this.announcer.announce('Game resumed.', { priority: 'assertive' });
      this.startTimerIfNeeded();
      return true;
    }
    return false;
  }

  private emitCurrentStepAnnouncement(): void {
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

  private startTimerIfNeeded(): void {
    const step = this.getCurrentStep();
    if (!step.timer || this.status !== 'playing') return;

    this.activeTimerId = setTimeout(() => {
      this.selectChoice(step.timer!.timeoutStepId);
    }, step.timer.durationSeconds * 1000);
  }

  private clearTimer(): void {
    if (this.activeTimerId) {
      clearTimeout(this.activeTimerId);
      this.activeTimerId = null;
    }
  }
}
