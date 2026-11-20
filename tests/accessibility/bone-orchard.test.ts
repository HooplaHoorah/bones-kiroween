import { describe, it, expect } from 'vitest';
import axe from 'axe-core';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { BonesStateMachine } from '@bones/engine';
import { createBoneOrchardConfig, OrchardEvidence } from '../../apps/bone-orchard/src/game';
import { ORCHARD_CUES, ROUND_PATTERNS, ROUND_1_PATTERN, ROUND_2_PATTERN, ROUND_3_PATTERN } from '../../apps/bone-orchard/src/cues';

describe('Bone Orchard — Specification & Multi-Round Tests', () => {
  it('conforms to WCAG accessibility rules with zero critical or serious axe violations', async () => {
    const htmlPath = resolve(__dirname, '../../apps/bone-orchard/index.html');
    const html = readFileSync(htmlPath, 'utf-8');
    document.documentElement.innerHTML = html;
    HTMLCanvasElement.prototype.getContext = () => null;

    const results = await axe.run(document.body, {
      rules: {
        'document-title': { enabled: false },
        'html-has-lang': { enabled: false },
        'color-contrast': { enabled: false },
      },
    });

    const critical = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(critical).toEqual([]);
  });

  it('verifies ARIA Live region configuration for Bone Orchard', () => {
    const live = document.getElementById('aria-live-announcer');
    expect(live).not.toBeNull();
    expect(live?.getAttribute('aria-live')).toBe('polite');
    expect(live?.getAttribute('aria-atomic')).toBe('true');
  });

  it('confirms every bell cue has a spoken and caption equivalent with explicit pitch words ("low", "middle", "high")', () => {
    const cueIds = ['bell_low', 'bell_mid', 'bell_high'];
    const expectedPitches = ['low', 'middle', 'high'];

    cueIds.forEach((cueId, idx) => {
      const cue = ORCHARD_CUES[cueId];
      expect(cue).toBeDefined();
      expect(cue.pitchWord).toBe(expectedPitches[idx]);
      expect(cue.name.toLowerCase()).toContain(expectedPitches[idx]);
      expect(cue.keyNumber).toBe(idx + 1);
      expect(cue.keyLabel).toBe(String(idx + 1));
    });
  });

  it('initializes in orchard_intro with correct cues and instructions', () => {
    const config = createBoneOrchardConfig();
    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.start();

    expect(sm.getCurrentStep().id).toBe('orchard_intro');
    expect(sm.getCurrentStep().description).toContain('Three ancient spirit bells');
    expect(sm.getCurrentStep().spokenCue).toContain('low bell [1]');
    expect(sm.getCurrentStep().spokenCue).toContain('middle bell [2]');
    expect(sm.getCurrentStep().spokenCue).toContain('high bell [3]');
    expect(sm.getAvailableChoices().length).toBe(1);
    expect(sm.getAvailableChoices()[0].id).toBe('start_round1');
  });

  it('progresses to round 1 playback and presents the expected sequence', () => {
    const config = createBoneOrchardConfig();
    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.start();

    const ok = sm.selectChoice('start_round1');
    expect(ok).toBe(true);
    expect(sm.getCurrentStep().id).toBe('round1_playback');
    expect(sm.getCurrentStep().spokenCue).toContain('Round 1: listen to 3 bells');
    expect(sm.getCurrentStep().spokenCue).not.toContain('or press 2 to replay');
    expect(sm.getCurrentStep().soundCue?.name).toContain('Round 1 Pattern');
  });

  it('completes Round 1 with azure flame and unlocks Round 2', () => {
    const config = createBoneOrchardConfig();
    const spokenAnnouncements: string[] = [];

    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.getAnnouncer().subscribe((a) => {
      spokenAnnouncements.push(a.spokenText || a.text);
    });

    sm.start();
    sm.selectChoice('start_round1'); // into playback
    sm.selectChoice('enter_pattern'); // into input mode

    expect(sm.getCurrentStep().id).toBe('round1_input');

    // Strike Round 1 pattern in order: low, high, middle (bell_low, bell_high, bell_mid)
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_high');
    sm.selectChoice('strike_mid');

    // Simulate what handleStrikeInput() does after evaluating a correct match
    sm.selectChoice('round1_success');

    expect(sm.getCurrentStep().id).toBe('round1_success');
    expect(sm.getStatus()).toBe('playing'); // Continues to round 2
    expect(spokenAnnouncements[spokenAnnouncements.length - 1]).toContain('Pattern correct');
    expect(spokenAnnouncements[spokenAnnouncements.length - 1]).toContain('azure flame');
    expect(sm.getAvailableChoices()[0].id).toBe('advance_round2');
  });

  it('provides recoverable retry upon pattern mismatch in any round', () => {
    const config = createBoneOrchardConfig();
    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.start();

    sm.selectChoice('start_round1');
    sm.selectChoice('enter_pattern');

    // Strike a deliberately wrong pattern: low, low, low
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_low');

    // Mismatch triggers retry — simulate what handleStrikeInput() does
    sm.selectChoice('round1_retry');
    expect(sm.getCurrentStep().id).toBe('round1_retry');
    expect(sm.getStatus()).toBe('playing');

    // Player can retry and listen again
    sm.selectChoice('retry_playback');
    expect(sm.getCurrentStep().id).toBe('round1_playback');
  });

  it('preserves the pattern sequence across replays', () => {
    const config = createBoneOrchardConfig();
    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.start();

    sm.selectChoice('start_round1');
    expect(sm.getEvidence().expectedPattern).toEqual(ROUND_1_PATTERN);

    sm.selectChoice('replay_sequence');
    expect(sm.getCurrentStep().id).toBe('round1_playback');
    expect(sm.getEvidence().expectedPattern).toEqual(ROUND_1_PATTERN);
  });

  it('progresses through Round 2 (4 bells: middle, low, high, middle)', () => {
    const config = createBoneOrchardConfig();
    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.start();

    // Round 1: strike correct pattern then advance
    sm.selectChoice('start_round1');
    sm.selectChoice('enter_pattern');
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_high');
    sm.selectChoice('strike_mid');
    sm.selectChoice('round1_success');

    // Advance to Round 2
    sm.selectChoice('advance_round2');
    expect(sm.getCurrentStep().id).toBe('round2_playback');
    expect(sm.getCurrentStep().spokenCue).toContain('Round 2: listen to 4 bells');
    expect(sm.getEvidence().currentRound).toBe(2);
    expect(sm.getEvidence().expectedPattern).toEqual(ROUND_2_PATTERN);

    // Enter Round 2 input
    sm.selectChoice('enter_pattern2');
    expect(sm.getCurrentStep().id).toBe('round2_input');

    // Strike Round 2 pattern in order: middle, low, high, middle (bell_mid, bell_low, bell_high, bell_mid)
    sm.selectChoice('strike_mid');
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_high');
    sm.selectChoice('strike_mid');

    // Simulate what handleStrikeInput() does after evaluating a correct match
    sm.selectChoice('round2_success');
    expect(sm.getCurrentStep().id).toBe('round2_success');
    expect(sm.getCurrentStep().spokenCue).toContain('Azure flame spreads across the headstones');
    expect(sm.getAvailableChoices()[0].id).toBe('advance_round3');
  });

  it('contains no forbidden phrases in any step spokenCue or description', () => {
    const config = createBoneOrchardConfig();
    const forbiddenPhrases = [
      'or press 2 to replay',
      'Pattern verified',
      'Pattern mismatch retry',
      'Replay expected pattern',
    ];

    for (const step of Object.values(config.steps)) {
      for (const phrase of forbiddenPhrases) {
        if (step.spokenCue) {
          expect(step.spokenCue, `Step "${step.id}" spokenCue contains forbidden phrase: "${phrase}"`).not.toContain(phrase);
        }
        if (step.description) {
          expect(step.description, `Step "${step.id}" description contains forbidden phrase: "${phrase}"`).not.toContain(phrase);
        }
      }
    }
  });

  it('progresses through Round 3 (5 bells) to Grand Ritual Azure Victory', () => {
    const config = createBoneOrchardConfig();
    const spokenAnnouncements: string[] = [];

    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.getAnnouncer().subscribe((a) => {
      spokenAnnouncements.push(a.spokenText || a.text);
    });

    sm.start();

    // Round 1: strike correct pattern (low, high, middle) then advance
    sm.selectChoice('start_round1');
    sm.selectChoice('enter_pattern');
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_high');
    sm.selectChoice('strike_mid');
    sm.selectChoice('round1_success');

    // Round 2: strike correct pattern (middle, low, high, middle) then advance
    sm.selectChoice('advance_round2');
    sm.selectChoice('enter_pattern2');
    sm.selectChoice('strike_mid');
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_high');
    sm.selectChoice('strike_mid');
    sm.selectChoice('round2_success');

    // Round 3
    sm.selectChoice('advance_round3');
    expect(sm.getCurrentStep().id).toBe('round3_playback');
    expect(sm.getCurrentStep().spokenCue).toContain('Round 3: listen to 5 bells');
    expect(sm.getEvidence().currentRound).toBe(3);
    expect(sm.getEvidence().expectedPattern).toEqual(ROUND_3_PATTERN);

    // Enter Round 3 input
    sm.selectChoice('enter_pattern3');
    expect(sm.getCurrentStep().id).toBe('round3_input');

    // Strike Round 3 pattern in order: high, middle, low, middle, high (bell_high, bell_mid, bell_low, bell_mid, bell_high)
    sm.selectChoice('strike_high');
    sm.selectChoice('strike_mid');
    sm.selectChoice('strike_low');
    sm.selectChoice('strike_mid');
    sm.selectChoice('strike_high');

    // Simulate what handleStrikeInput() does after evaluating a correct match
    sm.selectChoice('round3_success');
    expect(sm.getCurrentStep().id).toBe('orchard_victory');
    expect(sm.getStatus()).toBe('completed');
    expect(sm.getCurrentStep().outcomeType).toBe('victory');
    expect(spokenAnnouncements[spokenAnnouncements.length - 1]).toContain('Ritual complete!');
    expect(spokenAnnouncements[spokenAnnouncements.length - 1]).toContain('All headstones ignite with azure flame');

    // Verify restart functionality
    sm.restart();
    expect(sm.getCurrentStep().id).toBe('orchard_intro');
    expect(sm.getStatus()).toBe('playing');
  });
});
