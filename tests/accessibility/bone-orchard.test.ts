import { describe, it, expect } from 'vitest';
import axe from 'axe-core';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { BonesStateMachine } from '@bones/engine';
import { createBoneOrchardConfig, OrchardEvidence } from '../../apps/bone-orchard/src/game';
import { ROUND_1_PATTERN } from '../../apps/bone-orchard/src/cues';

describe('Bone Orchard — Round 1 Specification Tests', () => {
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
  it('initializes in orchard_intro with correct cues and instructions', () => {
    const config = createBoneOrchardConfig();
    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.start();

    expect(sm.getCurrentStep().id).toBe('orchard_intro');
    expect(sm.getCurrentStep().description).toContain('Three ancient spirit bells');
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
    expect(sm.getCurrentStep().spokenCue).toContain('Low Bell, High Bell, Mid Bell');
    expect(sm.getCurrentStep().soundCue?.name).toContain('Round 1 Pattern');
  });

  it('completes Round 1 with azure flame victory upon correct pattern input', () => {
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

    // Simulate correct pattern resolution
    sm.selectChoice('round1_success');

    expect(sm.getCurrentStep().id).toBe('round1_success');
    expect(sm.getStatus()).toBe('completed');
    expect(spokenAnnouncements[spokenAnnouncements.length - 1]).toContain('Pattern correct');
    expect(spokenAnnouncements[spokenAnnouncements.length - 1]).toContain('azure flame');
  });

  it('provides recoverable retry upon pattern mismatch', () => {
    const config = createBoneOrchardConfig();
    const sm = new BonesStateMachine<OrchardEvidence>(config);
    sm.start();

    sm.selectChoice('start_round1');
    sm.selectChoice('enter_pattern');

    // Mismatch triggers retry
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
});
