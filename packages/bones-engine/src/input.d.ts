import { BonesStateMachine } from './state-machine';
export interface InputHandlerOptions {
    onQuit?: () => void;
    onHelp?: () => void;
}
export declare class KeyboardInputRouter {
    private sm;
    private options;
    private keyListener;
    constructor(sm: BonesStateMachine, options?: InputHandlerOptions);
    attach(target?: EventTarget): void;
    detach(target?: EventTarget): void;
}
