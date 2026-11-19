import { describe, it, expect, beforeEach } from 'vitest';
import axe from 'axe-core';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { BonesStateMachine } from '@bones/engine';
import { createEchoManorSpikeConfig, EchoManorEvidence } from '../../apps/echo-manor/src/room';

describe('Accessibility & Spike Flow Tests', () => {
  let container: HTMLElement;

  beforeEach(() => {
    const htmlPath = resolve(__dirname, '../../apps/echo-manor/index.html');
    const html = readFileSync(htmlPath, 'utf-8');
    document.documentElement.innerHTML = html;
    container = document.body;
  });

  it('verifies Echo Manor DOM structure conforms to WCAG with axe-core', async () => {
    // Mock canvas getContext in jsdom to prevent axe ligature warning
    HTMLCanvasElement.prototype.getContext = () => null;

    const results = await axe.run(container, {
      rules: {
        'document-title': { enabled: false }, // jsdom environment
        'html-has-lang': { enabled: false },
        'color-contrast': { enabled: false }, // requires browser layout engine
      },
    });

    const criticalViolations = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    expect(criticalViolations).toEqual([]);
  });

  it('verifies ARIA Live region configuration for NVDA', () => {
    const liveRegion = document.getElementById('aria-live-announcer');
    expect(liveRegion).not.toBeNull();
    expect(liveRegion?.getAttribute('aria-live')).toBe('polite');
    expect(liveRegion?.getAttribute('aria-atomic')).toBe('true');
  });

  it('completes the full spike sequence: intro -> key -> door -> escaped', () => {
    const config = createEchoManorSpikeConfig();
    const spokenEvents: string[] = [];

    const sm = new BonesStateMachine<EchoManorEvidence>(config);
    sm.getAnnouncer().subscribe((announcement) => {
      spokenEvents.push(announcement.spokenText || announcement.text);
    });

    // 1. Game start / room description
    sm.start();
    expect(sm.getCurrentStep().id).toBe('room1_intro');
    expect(spokenEvents[0]).toContain('You wake on cold stone tiles');
    expect(spokenEvents[0]).toContain('A key glints to your left');

    // 2. Pick up the key
    const pickedUp = sm.selectChoice('pickup_key');
    expect(pickedUp).toBe(true);
    expect(sm.getCurrentStep().id).toBe('room1_key_taken');
    expect(sm.getEvidence().hasKey).toBe(true);
    expect(spokenEvents[1]).toContain('Key acquired');

    // 3. Open the door to escape Room 1
    const escaped = sm.selectChoice('open_door_with_key');
    expect(escaped).toBe(true);
    expect(sm.getCurrentStep().id).toBe('room1_escaped');
    expect(spokenEvents[2]).toBe('You escaped the first room.');

    // 4. Enter Room 2 (Whispering Gallery)
    const entered = sm.selectChoice('enter_room2');
    expect(entered).toBe(true);
    expect(sm.getCurrentStep().id).toBe('room2_intro');
    expect(spokenEvents[3]).toContain('Whispering Gallery');
    expect(spokenEvents[3]).toContain('right');

    // 5. Solve Room 2 puzzle (lift latch to right)
    const latchSolved = sm.selectChoice('examine_latch');
    expect(latchSolved).toBe(true);
    expect(sm.getCurrentStep().id).toBe('room2_latch_solved');

    // 6. Complete final escape
    const escapedManor = sm.selectChoice('pass_through_gate');
    expect(escapedManor).toBe(true);
    expect(sm.getCurrentStep().id).toBe('room2_escaped');
    expect(sm.getStatus()).toBe('completed');
    expect(spokenEvents[5]).toContain('You have escaped Echo Manor');
  });
});
