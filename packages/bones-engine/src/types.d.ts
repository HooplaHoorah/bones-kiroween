export type PanningDirection = 'left' | 'right' | 'center';
export interface SoundCue {
    id: string;
    name: string;
    pan?: number;
    directionalText?: PanningDirection;
    volume?: number;
    durationMs?: number;
}
export interface Choice<TEvidence = Record<string, unknown>> {
    id: string;
    label: string;
    shortcut?: string;
    targetStepId: string;
    evidenceRequired?: Partial<TEvidence>;
    evidenceProvided?: Partial<TEvidence>;
    itemsRequired?: string[];
    itemsProvided?: string[];
    itemsConsumed?: string[];
    disabledReason?: string;
}
export interface StepTimer {
    durationSeconds: number;
    timeoutStepId: string;
    warningSeconds?: number[];
}
export interface Step<TEvidence = Record<string, unknown>> {
    id: string;
    title: string;
    description: string;
    spokenCue?: string;
    soundCue?: SoundCue;
    choices: Choice<TEvidence>[];
    timer?: StepTimer;
    isTerminal?: boolean;
    outcomeType?: 'victory' | 'defeat' | 'neutral';
}
export interface Announcement {
    id: string;
    text: string;
    priority: 'polite' | 'assertive';
    spokenText?: string;
    soundCue?: SoundCue;
    timestamp: number;
}
export type AnnounceListener = (announcement: Announcement) => void;
export type EngineStatus = 'idle' | 'playing' | 'paused' | 'completed';
export interface EngineConfig<TEvidence = Record<string, unknown>> {
    initialStepId: string;
    steps: Record<string, Step<TEvidence>>;
    initialEvidence?: TEvidence;
    initialInventory?: string[];
    onAnnounce?: AnnounceListener;
}
