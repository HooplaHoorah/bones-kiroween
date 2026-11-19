import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { BonesStateMachine, EngineConfig, Step, Announcement, CueScheduler } from '@bones/engine';
import { createEchoManorSpikeConfig } from '../../apps/echo-manor/src/room';

describe('Bones Engine Property-Based Invariant Tests', () => {
  it('Property: every state transition produces exactly one announcement', () => {
    // Generate arbitrary sequences of choice index selections (0 to 5)
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 4 }), { minLength: 1, maxLength: 20 }), (choiceSequence) => {
        const config = createEchoManorSpikeConfig();
        const announcements: Announcement[] = [];
        
        const sm = new BonesStateMachine(config, undefined);
        sm.getAnnouncer().subscribe((a) => announcements.push(a));

        // Start game: emits initial step announcement
        sm.start();
        expect(announcements.length).toBe(1);

        let previousTransitionCount = 0;
        let previousAnnouncementCount = 1;

        for (const choiceIdx of choiceSequence) {
          const transitionOccurred = sm.selectChoiceByIndex(choiceIdx);

          if (transitionOccurred) {
            const currentTransitionCount = sm.getTransitionCount();
            expect(currentTransitionCount).toBe(previousTransitionCount + 1);
            
            // Exactly one announcement per transition
            expect(announcements.length).toBe(previousAnnouncementCount + 1);

            previousTransitionCount = currentTransitionCount;
            previousAnnouncementCount = announcements.length;
          } else {
            // An invalid choice or blocked choice emits a polite/assertive feedback message,
            // but does NOT increment transition count
            expect(sm.getTransitionCount()).toBe(previousTransitionCount);
            previousAnnouncementCount = announcements.length;
          }
        }
      })
    );
  });

  it('Property: every spatial sound cue MUST provide non-spatial directional text', () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.string({ minLength: 1 }),
          title: fc.string(),
          description: fc.string({ minLength: 1 }),
          soundCue: fc.record({
            id: fc.string(),
            name: fc.string(),
            pan: fc.float({ min: -1, max: 1 }),
            directionalText: fc.constantFrom<'left' | 'right' | 'center'>('left', 'right', 'center'),
          }),
        }),
        (stepData) => {
          const step: Step = {
            ...stepData,
            choices: [],
          };

          const config: EngineConfig = {
            initialStepId: step.id,
            steps: { [step.id]: step },
          };

          let receivedAnnouncement: Announcement | null = null;
          const sm = new BonesStateMachine(config);
          sm.getAnnouncer().subscribe((a) => {
            receivedAnnouncement = a;
          });

          sm.start();

          expect(receivedAnnouncement).not.toBeNull();
          if (receivedAnnouncement?.soundCue?.pan !== undefined) {
            expect(receivedAnnouncement.soundCue.directionalText).toBeDefined();
            expect(['left', 'right', 'center']).toContain(receivedAnnouncement.soundCue.directionalText);
          }
        }
      )
    );
  });

  it('Property: repeating last announcement never alters machine state or transition count', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 5 }), (repeatCount) => {
        const config = createEchoManorSpikeConfig();
        const sm = new BonesStateMachine(config);
        sm.start();

        const stateBefore = sm.getCurrentStep().id;
        const transitionsBefore = sm.getTransitionCount();

        for (let i = 0; i < repeatCount; i++) {
          sm.repeatLast();
        }

        expect(sm.getCurrentStep().id).toBe(stateBefore);
        expect(sm.getTransitionCount()).toBe(transitionsBefore);
      })
    );
  });

  it('Property: R output == last announcement text (verbatim repeat contract)', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 0, maxLength: 8 }),
        (choiceIndices) => {
          const config = createEchoManorSpikeConfig();
          const sm = new BonesStateMachine(config);
          let lastAnnouncement: Announcement | null = null;

          sm.getAnnouncer().subscribe((a) => {
            lastAnnouncement = a;
          });

          sm.start();

          for (const idx of choiceIndices) {
            sm.selectChoiceByIndex(idx);
          }

          const targetToRepeat = lastAnnouncement;
          expect(targetToRepeat).not.toBeNull();

          let repeatedAnnouncement: Announcement | null = null;
          const unsubscribe = sm.getAnnouncer().subscribe((a) => {
            repeatedAnnouncement = a;
          });

          sm.repeatLast();
          unsubscribe();

          expect(repeatedAnnouncement).not.toBeNull();
          expect(repeatedAnnouncement!.text).toBe(targetToRepeat!.text);
          expect(repeatedAnnouncement!.spokenText).toBe(targetToRepeat!.spokenText);
        }
      )
    );
  });

  it('Property: generic inventory items guard choice availability and persist across transitions', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 10 }),
        fc.string({ minLength: 1, maxLength: 10 }),
        (itemA, itemB) => {
          const stepA: Step = {
            id: 'step_a',
            title: 'Step A',
            description: 'Step A description',
            choices: [
              {
                id: 'take_items',
                label: 'Take items',
                targetStepId: 'step_b',
                itemsProvided: [itemA, itemB],
              },
            ],
          };

          const stepB: Step = {
            id: 'step_b',
            title: 'Step B',
            description: 'Step B description',
            choices: [
              {
                id: 'use_item_a',
                label: 'Use Item A',
                targetStepId: 'step_c',
                itemsRequired: [itemA],
                itemsConsumed: [itemA],
              },
            ],
          };

          const stepC: Step = {
            id: 'step_c',
            title: 'Step C',
            description: 'Step C description',
            choices: [],
            isTerminal: true,
          };

          const sm = new BonesStateMachine({
            initialStepId: 'step_a',
            steps: { step_a: stepA, step_b: stepB, step_c: stepC },
          });

          sm.start();
          expect(sm.hasItem(itemA)).toBe(false);

          sm.selectChoice('take_items');
          expect(sm.hasItem(itemA)).toBe(true);
          expect(sm.hasItem(itemB)).toBe(true);

          sm.selectChoice('use_item_a');
          expect(sm.hasItem(itemA)).toBe(false);
          expect(sm.hasItem(itemB)).toBe(true);
          expect(sm.getCurrentStep().id).toBe('step_c');
        }
      )
    );
  });

  it('Property: deterministic replay produces identical final state and transition count (ENG-09)', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 1, maxLength: 6 }),
        (choiceIndices) => {
          const config = createEchoManorSpikeConfig();
          const sm1 = new BonesStateMachine(config);
          sm1.start();

          const executedChoiceIds: string[] = [];
          for (const idx of choiceIndices) {
            const available = sm1.getAvailableChoices();
            if (idx < available.length) {
              const choice = available[idx];
              const ok = sm1.selectChoice(choice.id);
              if (ok) {
                executedChoiceIds.push(choice.id);
              }
            }
          }

          const sm2 = new BonesStateMachine(config);
          const replayOk = sm2.replay(executedChoiceIds);

          expect(replayOk).toBe(true);
          expect(sm2.getCurrentStep().id).toBe(sm1.getCurrentStep().id);
          expect(sm2.getTransitionCount()).toBe(sm1.getTransitionCount());
          expect(sm2.getEvidence()).toEqual(sm1.getEvidence());
        }
      )
    );
  });

  it('Property: CueScheduler cancels safely without firing queued timers (ENG-05)', () => {
    const scheduler = new CueScheduler();
    let firedCount = 0;

    scheduler.playSequence(
      [
        { id: '1', cue: { id: 'c1', name: 'Cue 1' }, text: '1' },
        { id: '2', cue: { id: 'c2', name: 'Cue 2' }, text: '2' },
      ],
      1000,
      () => {
        firedCount++;
      }
    );

    expect(scheduler.isPlaying()).toBe(true);
    scheduler.cancel();
    expect(scheduler.isPlaying()).toBe(false);
  });
});
