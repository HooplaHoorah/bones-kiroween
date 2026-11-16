import { Announcer } from './announcer';
import { EngineConfig, EngineStatus, Step, Choice } from './types';
export declare class BonesStateMachine<TEvidence extends Record<string, unknown> = Record<string, unknown>> {
    private config;
    private steps;
    private currentStepId;
    private evidence;
    private status;
    private announcer;
    private activeTimerId;
    private transitionCount;
    constructor(config: EngineConfig<TEvidence>, announcer?: Announcer);
    restart(): void;
    start(): void;
    getCurrentStep(): Step<TEvidence>;
    getEvidence(): Readonly<TEvidence>;
    getStatus(): EngineStatus;
    getAnnouncer(): Announcer;
    getTransitionCount(): number;
    getAvailableChoices(): Choice<TEvidence>[];
    isChoiceAvailable(choice: Choice<TEvidence>): boolean;
    selectChoice(choiceId: string): boolean;
    selectChoiceByIndex(index: number): boolean;
    repeatLast(): void;
    togglePause(): boolean;
    private emitCurrentStepAnnouncement;
    private startTimerIfNeeded;
    private clearTimer;
}
