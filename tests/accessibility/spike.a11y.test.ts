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

    // 3. Open the door
    const escaped = sm.selectChoice('open_door_with_key');
    expect(escaped).toBe(true);
    expect(sm.getCurrentStep().id).toBe('room1_escaped');
    expect(sm.getStatus()).toBe('completed');
    expect(spokenEvents[2]).toBe('You escaped the first room.');
  });
});
