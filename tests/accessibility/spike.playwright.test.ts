// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { chromium, Browser, Page } from 'playwright';
import { createServer, ViteDevServer } from 'vite';
import { AxeBuilder } from '@axe-core/playwright';
import path from 'path';
import { ORCHARD_CUES, ROUND_PATTERNS } from '../../apps/bone-orchard/src/cues';

describe('Playwright End-to-End Keyboard Tests (real Chromium)', () => {
  let echoServer: ViteDevServer | undefined;
  let orchardServer: ViteDevServer | undefined;
  let browser: Browser;
  const echoUrl = 'http://localhost:5173';
  const orchardUrl = 'http://localhost:5174';

  // Reuse an already-running dev server on the app's real port; otherwise start one there (strictPort).
  async function ensureServer(app: 'echo-manor' | 'bone-orchard', url: string, port: number, title: string) {
    try {
      const res = await fetch(url);
      if (res.ok && (await res.text()).includes(title)) return undefined;
    } catch {
      // not running, start below
    }
    const server = await createServer({
      configFile: path.resolve(__dirname, `../../apps/${app}/vite.config.ts`),
      root: path.resolve(__dirname, `../../apps/${app}`),
      server: { port, strictPort: true },
    });
    await server.listen();
    return server;
  }

  beforeAll(async () => {
    echoServer = await ensureServer('echo-manor', echoUrl, 5173, 'Echo Manor');
    orchardServer = await ensureServer('bone-orchard', orchardUrl, 5174, 'Bone Orchard');
    browser = await chromium.launch({ headless: true });
  }, 35000);

  afterAll(async () => {
    await browser?.close();
    await echoServer?.close();
    await orchardServer?.close();
  });

  it('(a) on a fresh page load, focus is on Begin', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(echoUrl);

    // Axe accessibility baseline
    const initialAxe = await new AxeBuilder({ page }).analyze();
    const criticalViolations = initialAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);

    const startBtn = page.locator('#start-btn');
    expect(await startBtn.evaluate((el) => el === document.activeElement)).toBe(true);

    await context.close();
  });

  it('(b) after Enter, focus is inside the role="application" container', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(echoUrl);

    const gameSection = page.locator('#game-section');

    // Press Enter on Begin button
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    expect(await gameSection.evaluate((el) => el === document.activeElement)).toBe(true);
    expect(await gameSection.getAttribute('role')).toBe('application');
    expect(await gameSection.getAttribute('aria-label')).toBe('Echo Manor');

    await context.close();
  });

  it('(c) a full Echo Manor keyboard run: Room 1 wrong door -> key -> door -> Room 2 rope -> latch -> gate, ending with "You have escaped Echo Manor"', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(echoUrl);

    const liveAnnouncer = page.locator('#aria-live-announcer');
    const captionDisplay = page.locator('#caption-display');
    const muteBtn = page.locator('#mute-btn');

    // Start game via Enter
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    // Initial room 1 intro
    expect(await captionDisplay.textContent()).toContain('You wake on cold stone tiles');
    expect(await liveAnnouncer.textContent()).toContain('A key glints to your left');

    // 1. Wrong door first: Press 1 ('Try to open the oak door')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('door is locked tight');
    expect(await liveAnnouncer.textContent()).toContain('door is locked tight');

    // 2. Pick up key: Press 1 ('Pick up the key to your left')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('You reach down to your left and grasp the cold silver key');
    expect(await liveAnnouncer.textContent()).toContain('Key acquired');

    // 3. Open door with key: Press 1 ('Insert the key and open the door')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('The key slides into the lock and turns with a resonant click');
    expect(await liveAnnouncer.textContent()).toContain('You escaped the first room');

    // Enter Room 2 (The Whispering Gallery): Press 1
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('Faded portraits line an arched gallery');
    expect(await liveAnnouncer.textContent()).toContain('Whispering Gallery');

    // 4. Room 2 Rope trap: Press 1 ('Pull the dangling center rope')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('loose stone collapses from the ceiling');
    expect(await liveAnnouncer.textContent()).toContain('collapses with a crash');

    // 5. Room 2 Latch solved: Press 1 ('Reach right and lift the iron latch')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('lift the heavy iron latch');
    expect(await liveAnnouncer.textContent()).toContain('release the latch to your right');

    // 6. Gate escape: Press 1 ('Step through the archway into the moonlit courtyard')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('Cold autumn wind fills your lungs');
    expect(await captionDisplay.textContent()).toContain('You have escaped Echo Manor');
    expect(await liveAnnouncer.textContent()).toContain('You have escaped Echo Manor');

    // Controls check: Mute toggle (M)
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(200);
    expect(await muteBtn.getAttribute('aria-pressed')).toBe('true');
    expect(await liveAnnouncer.textContent()).toContain('Audio cues muted');

    await page.keyboard.press('KeyM');
    await page.waitForTimeout(200);
    expect(await muteBtn.getAttribute('aria-pressed')).toBe('false');
    expect(await liveAnnouncer.textContent()).toContain('Audio cues unmuted');

    await context.close();
  });

  it('(d) R puts the same text into the live region twice in a row', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(echoUrl);

    const liveAnnouncer = page.locator('#aria-live-announcer');

    // Start game
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    const initialSpokenText = await liveAnnouncer.textContent();
    expect(initialSpokenText).toBeTruthy();

    // Set up DOM MutationObserver to track textContent mutations on the live region
    await page.evaluate(() => {
      (window as any).__liveMutations = [];
      const el = document.getElementById('aria-live-announcer');
      if (el) {
        const observer = new MutationObserver(() => {
          (window as any).__liveMutations.push(el.textContent);
        });
        observer.observe(el, { childList: true, characterData: true, subtree: true });
      }
    });

    // 1st R press: Repeat last announcement
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(150); // allow 50ms clear-then-set timeout
    expect(await liveAnnouncer.textContent()).toBe(initialSpokenText);

    // 2nd R press: Repeat the exact same announcement again
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(150);
    expect(await liveAnnouncer.textContent()).toBe(initialSpokenText);

    // Inspect the recorded DOM mutations
    const mutations: string[] = await page.evaluate(() => (window as any).__liveMutations);
    expect(mutations.length).toBeGreaterThanOrEqual(4);
    // Verifies that between the repeats, the region cleared ("") and then re-set the identical text
    expect(mutations[0]).toBe('');
    expect(mutations[1]).toBe(initialSpokenText);
    expect(mutations[2]).toBe('');
    expect(mutations[3]).toBe(initialSpokenText);

    await context.close();
  });

  it('(e) Bone Orchard round 1 by keyboard', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(orchardUrl);

    // Axe check on start
    const initialAxe = await new AxeBuilder({ page }).analyze();
    const criticalViolations = initialAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);

    const liveAnnouncer = page.locator('#aria-live-announcer');
    const captionDisplay = page.locator('#caption-display');
    const startBtn = page.locator('#start-btn');
    const gameSection = page.locator('#game-section');
    const muteBtn = page.locator('#mute-btn');

    // Verify focus on start
    expect(await startBtn.evaluate((el) => el === document.activeElement)).toBe(true);

    // Enter starts ritual
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    expect(await gameSection.evaluate((el) => el === document.activeElement)).toBe(true);
    expect(await gameSection.getAttribute('role')).toBe('application');
    expect(await gameSection.getAttribute('aria-label')).toBe('Bone Orchard');

    // Intro announcement
    expect(await captionDisplay.textContent()).toContain('Three ancient spirit bells');
    expect(await liveAnnouncer.textContent()).toContain('Bone Orchard');

    // Test L (describe round and controls)
    await page.keyboard.press('KeyL');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Three ancient spirit bells');

    // Advance to Round 1 playback: Press 1 (Assist is off by default: no pitch names)
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Round 1: listen to 3 bells');
    expect(await liveAnnouncer.textContent()).not.toMatch(/\b(low|middle|high)\b/i);

    // Advance to pattern input: Press 1
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Enter the 3 bells. 1 low, 2 middle, 3 high.');

    // Strike sequence: 1 (Low Bell) -> 3 (High Bell) -> 2 (Middle Bell)
    // Assist is off: captions give the bell position only and the live region has no pitch words
    const pitchWords = /\b(low|middle|high)\b/i;
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('Bell 1 of 3');
    expect(await liveAnnouncer.textContent()).not.toMatch(pitchWords);

    await page.keyboard.press('Digit3');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('Bell 2 of 3');
    expect(await liveAnnouncer.textContent()).not.toMatch(pitchWords);

    await page.keyboard.press('Digit2');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('Bell 3 of 3');
    expect(await liveAnnouncer.textContent()).not.toMatch(pitchWords);

    // Wait for pattern evaluation (400ms in app)
    await page.waitForTimeout(500);

    // Verify Round 1 cleared announcement
    expect(await captionDisplay.textContent()).toContain('azure flame');
    expect(await liveAnnouncer.textContent()).toContain('azure flame');

    // Test Mute toggle (M)
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(200);
    expect(await muteBtn.getAttribute('aria-pressed')).toBe('true');
    expect(await liveAnnouncer.textContent()).toContain('Audio cues muted');

    await page.keyboard.press('KeyM');
    await page.waitForTimeout(200);
    expect(await muteBtn.getAttribute('aria-pressed')).toBe('false');
    expect(await liveAnnouncer.textContent()).toContain('Audio cues unmuted');

    await context.close();
  });

  it('(f) Bone Orchard: R repeats the pattern with position-only captions (Assist off), L describes the round, rounds 2-3 with a recoverable mistake and victory', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(orchardUrl);

    const live = page.locator('#aria-live-announcer');
    const caption = page.locator('#caption-display');
    const gameSection = page.locator('#game-section');
    const captionHas = (text: string) =>
      page.waitForFunction(
        (t) => (document.getElementById('caption-display')?.textContent || '').includes(t),
        text,
        { timeout: 5000 }
      );
    const press = async (key: string, wait = 150) => {
      await page.keyboard.press(key);
      await page.waitForTimeout(wait);
    };

    await press('Enter', 200);
    await press('Digit1'); // Round 1 playback
    const patternText = await live.textContent();
    expect(patternText).toContain('Round 1: listen to 3 bells');
    // Assist is off: captions give each bell's position only during playback
    await captionHas('Bell 1 of 3');
    await captionHas('Bell 2 of 3');
    await captionHas('Bell 3 of 3');
    // After playback the caption says playback is complete (no pitch words with Assist off)
    await captionHas('Round 1 playback complete');
    // L describes the round and its controls
    await press('KeyL');
    expect(await live.textContent()).toContain('Round 1 of 3 pattern playback');
    expect(await live.textContent()).toContain('Press M to mute');

    // R repeats the pattern (not L's description), twice in a row, same text both times
    await press('KeyR');
    expect(await live.textContent()).toBe(patternText);
    await captionHas('Bell 1 of 3');
    await press('KeyR');
    expect(await live.textContent()).toBe(patternText);
    await captionHas('Bell 3 of 3');

    // Round 1: enter 1-3-2
    await press('Digit1');
    for (const k of ['Digit1', 'Digit3', 'Digit2']) await press(k, 100);
    await page.waitForTimeout(500);
    expect(await live.textContent()).toContain('Press 1 to begin Round 2');

    // Round 2: 4 bells, first attempt wrong, recover, then correct (2-1-3-2)
    await press('Digit1');
    expect(await live.textContent()).toContain('Round 2: listen to 4 bells');
    await press('Digit1');
    for (const k of ['Digit1', 'Digit1', 'Digit1']) await press(k, 100);
    expect(await caption.textContent()).toContain('Bell 3 of 4');
    await press('Digit1', 600);
    expect(await live.textContent()).toContain('Pattern incorrect');
    await press('Digit1'); // retry -> playback
    expect(await live.textContent()).toContain('Round 2: listen to 4 bells');
    await press('Digit1'); // -> input
    for (const k of ['Digit2', 'Digit1', 'Digit3', 'Digit2']) await press(k, 100);
    await page.waitForTimeout(500);
    expect(await live.textContent()).toContain('Azure flame spreads');

    // Round 3: 5 bells (3-2-1-2-3) -> final victory
    await press('Digit1');
    expect(await live.textContent()).toContain('Round 3: listen to 5 bells');
    await press('Digit1');
    for (const k of ['Digit3', 'Digit2', 'Digit1', 'Digit2', 'Digit3']) await press(k, 100);
    await page.waitForTimeout(500);
    expect(await live.textContent()).toContain('Ritual complete!');
    expect(await live.textContent()).toContain('You have mastered the Bone Orchard');

    // Focus never left the application container
    expect(await gameSection.evaluate((el) => el === document.activeElement)).toBe(true);

    await context.close();
  });

  // ── Helpers for the Assist-mode and input-key tests (g)-(j) ──────────────
  const PITCH_WORDS = /\b(low|middle|high)\b/i;

  async function openOrchard() {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(orchardUrl);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const press = async (key: string, wait = 150) => {
      await page.keyboard.press(key);
      await page.waitForTimeout(wait);
    };
    return { context, page, press };
  }

  // Records every non-empty value written to the live region and the caption, plus one
  // ordered stream of both (w.__events) so tests can check what happened first.
  async function startCollectors(page: Page) {
    await page.evaluate(() => {
      const w = window as any;
      // Re-installing (e.g. once per round) must not leave the previous observers recording too
      (w.__observers || []).forEach((o: MutationObserver) => o.disconnect());
      w.__live = [];
      w.__captions = [];
      w.__events = [];
      const live = document.getElementById('aria-live-announcer')!;
      const cap = document.getElementById('caption-display')!;
      const opts = { childList: true, characterData: true, subtree: true };
      w.__observers = [
        new MutationObserver(() => {
          if (live.textContent) {
            w.__live.push(live.textContent);
            w.__events.push({ kind: 'live', text: live.textContent });
          }
        }),
        new MutationObserver(() => {
          if (cap.textContent) {
            w.__captions.push(cap.textContent);
            w.__events.push({ kind: 'caption', text: cap.textContent });
          }
        }),
      ];
      w.__observers[0].observe(live, opts);
      w.__observers[1].observe(cap, opts);
      w.__logStart = document.querySelectorAll('#event-log .log-entry').length;
    });
  }

  const liveValues = (page: Page) => page.evaluate(() => (window as any).__live as string[]);
  const clearLiveValues = (page: Page) => page.evaluate(() => { (window as any).__live = []; });

  it('(g) AC-15: with Assist off, no pitch names in the live region, captions, event log or buttons during playback', async () => {
    const { context, page, press } = await openOrchard();
    await startCollectors(page);

    await press('Digit1', 0); // Round 1 playback
    await page.waitForFunction(
      () => (document.getElementById('caption-display')?.textContent || '').includes('playback complete'),
      undefined,
      { timeout: 5000 }
    );

    const seen = await page.evaluate(() => {
      const w = window as any;
      w.__observers.forEach((o: MutationObserver) => o.disconnect());
      return {
        live: w.__live as string[],
        captions: w.__captions as string[],
        log: [...document.querySelectorAll('#event-log .log-entry')]
          .slice(w.__logStart)
          .map((e) => e.textContent || ''),
        buttons: [...document.querySelectorAll('#choices-container button')].map(
          (b) => `${b.textContent} | ${b.getAttribute('aria-label')}`
        ),
      };
    });

    expect(seen.live.length).toBeGreaterThan(0);
    expect(seen.live).toContain('Round 1: listen to 3 bells.');
    for (const t of seen.live) expect(t).not.toMatch(PITCH_WORDS);
    expect(seen.captions).toContain('Bell 1 of 3');
    for (const t of seen.captions) expect(t).not.toMatch(PITCH_WORDS);
    expect(seen.log.some((t) => t.includes('Bell 1 of 3 rang.'))).toBe(true);
    for (const t of seen.log) expect(t).not.toMatch(PITCH_WORDS);
    expect(seen.buttons.length).toBeGreaterThan(0);
    for (const t of seen.buttons) expect(t).not.toMatch(PITCH_WORDS);

    await context.close();
  });

  it('(h) AC-16: with Assist on, pitch names appear in captions and the live region during playback', async () => {
    const { context, page, press } = await openOrchard();
    const live = page.locator('#aria-live-announcer');

    await press('KeyA');
    expect(await live.textContent()).toContain('Assist on: bell names will be spoken and shown');

    await startCollectors(page);
    await press('Digit1', 0); // Round 1 playback
    const pattern = ROUND_PATTERNS[1];
    const bellCaptions = () =>
      page.evaluate(() =>
        ((window as any).__captions as string[]).filter((c) => / Bell \((low|middle|high)\)$/.test(c))
      );

    // First bell caption carries the first bell's pitch word
    await page.waitForFunction(
      () => ((window as any).__captions as string[]).some((c) => / Bell \((low|middle|high)\)$/.test(c)),
      undefined,
      { timeout: 5000 }
    );
    expect((await bellCaptions())[0]).toContain(ORCHARD_CUES[pattern[0]].pitchWord);

    // All bell captions, in order, each carry that bell's pitch word
    await page.waitForFunction(
      (n) => ((window as any).__captions as string[]).filter((c) => / Bell \((low|middle|high)\)$/.test(c)).length >= n,
      pattern.length,
      { timeout: 5000 }
    );
    const captions = await bellCaptions();
    expect(captions.length).toBe(pattern.length);
    pattern.forEach((cueId, i) => expect(captions[i]).toContain(ORCHARD_CUES[cueId].pitchWord));

    // The live region speaks the bell names once playback completes (concise format: "Low, High, Middle")
    await page.waitForFunction(
      () => (document.getElementById('aria-live-announcer')?.textContent || '').includes('pattern complete'),
      undefined,
      { timeout: 5000 }
    );
    const spoken = (await live.textContent()) || '';
    expect(spoken).toContain('Round 1 pattern complete: Low, High, Middle.');
    expect(spoken).not.toContain('Low Bell (low)');
    for (const cueId of pattern) expect(spoken.toLowerCase()).toContain(ORCHARD_CUES[cueId].pitchWord);

    // Assist-on strikes use one consistent pattern ("<Pitch> bell, M of N") across non-final and final bells
    await press('Digit1', 200); // Round 1 input
    await press('Digit1');
    expect(await page.locator('#caption-display').textContent()).toBe('Low bell, 1 of 3');
    expect(await live.textContent()).toBe('Low bell, 1 of 3');
    await press('Digit3');
    expect(await page.locator('#caption-display').textContent()).toBe('High bell, 2 of 3');
    expect(await live.textContent()).toBe('High bell, 2 of 3');
    await press('Digit2', 150);
    expect(await page.locator('#caption-display').textContent()).toBe('Middle bell, 3 of 3');
    expect((await live.textContent()) || '').toMatch(/^Middle bell, 3 of 3\. Pattern correct!/);

    await context.close();
  });

  it('(i) AC-17: keys 4, 5 and 6 do nothing during input', async () => {
    const { context, page, press } = await openOrchard();
    await press('Digit1'); // Round 1 playback
    await press('Digit1', 200); // Round 1 input
    expect(await page.locator('#room-title').textContent()).toBe('Round 1: Enter Pattern');

    const state = () =>
      page.evaluate(() => ({
        live: document.getElementById('aria-live-announcer')?.textContent,
        caption: document.getElementById('caption-display')?.textContent,
        logCount: document.querySelectorAll('#event-log .log-entry').length,
        title: document.getElementById('room-title')?.textContent,
      }));
    const before = await state();
    expect(before.live).toContain('Enter the 3 bells');

    for (const key of ['Digit4', 'Digit5', 'Digit6']) {
      await press(key, 100);
      expect(await state()).toEqual(before);
    }

    // Only the three bell-strike buttons and the replay button are rendered
    const buttons = await page.locator('#choices-container button').allTextContents();
    expect(buttons.length).toBe(4);
    expect(buttons[0]).toContain('Strike Bell 1');
    expect(buttons[1]).toContain('Strike Bell 2');
    expect(buttons[2]).toContain('Strike Bell 3');
    expect(buttons[3]).toContain('Hear the bells again (R)');

    await context.close();
  });

  it('(j) AC-18: the final bell strike causes exactly one live-region update (correct, mismatch and victory)', async () => {
    const { context, page, press } = await openOrchard();
    await press('Digit1'); // Round 1 playback
    await press('Digit1', 200); // Round 1 input
    await startCollectors(page);

    // Round 1 (correct: 1-3-2): one update per non-final strike
    await press('Digit1');
    await press('Digit3');
    expect(await liveValues(page)).toHaveLength(2);
    await clearLiveValues(page);
    await press('Digit2', 500);
    let after = await liveValues(page);
    expect(after).toHaveLength(1);
    expect(after[0]).toContain('3 of 3');
    expect(after[0]).toMatch(/correct|incorrect/);
    expect(after[0]).toContain('Pattern correct!');

    // Round 2 mismatch (1-1-1-1): exactly one update on the final strike
    await press('Digit1'); // Round 2 playback
    await press('Digit1', 200); // Round 2 input
    for (const k of ['Digit1', 'Digit1', 'Digit1']) await press(k);
    await clearLiveValues(page);
    await press('Digit1', 500);
    after = await liveValues(page);
    expect(after).toHaveLength(1);
    expect(after[0]).toContain('4 of 4');
    expect(after[0]).toContain('Pattern incorrect');

    // Recover and clear Round 2 (2-1-3-2)
    await press('Digit1'); // retry -> Round 2 playback
    await press('Digit1', 200); // Round 2 input
    for (const k of ['Digit2', 'Digit1', 'Digit3']) await press(k);
    await press('Digit2', 500);

    // Round 3 victory (3-2-1-2-3): exactly one update on the final strike
    await press('Digit1'); // Round 3 playback
    await press('Digit1', 200); // Round 3 input
    for (const k of ['Digit3', 'Digit2', 'Digit1', 'Digit2']) await press(k);
    await clearLiveValues(page);
    await press('Digit3', 500);
    after = await liveValues(page);
    expect(after).toHaveLength(1);
    expect(after[0]).toContain('5 of 5');
    expect(after[0]).toContain('Ritual complete!');
    expect(after[0]).toContain('You have mastered the Bone Orchard');
    expect(after[0]).toContain('Press 1 to restart.');

    // The victory screen still offers an accessible restart action (ORCH-10)
    expect(await page.locator('#choices-container').textContent()).toContain('Restart Bone Orchard');

    await context.close();
  });

  it('(k) with Assist off, after playback the live region says "Press 1 when ready" with no pitch names', async () => {
    const { context, page, press } = await openOrchard();
    await startCollectors(page);
    await press('Digit1', 0); // Round 1 playback

    await page.waitForFunction(
      () => (document.getElementById('aria-live-announcer')?.textContent || '').includes('Press 1 when ready'),
      undefined,
      { timeout: 6000 }
    );
    const finalLive = (await page.locator('#aria-live-announcer').textContent()) || '';
    expect(finalLive).toContain('Press 1 when ready');
    expect(finalLive).not.toMatch(PITCH_WORDS);

    const events: { kind: string; text: string }[] = await page.evaluate(() => (window as any).__events);
    const liveTexts = events.filter((e) => e.kind === 'live').map((e) => e.text);
    // Two separate live updates: the start announcement, then the prompt. Neither merged into the other.
    expect(liveTexts).toEqual([
      'Round 1: listen to 3 bells.',
      'Round 1 playback complete. Press 1 when ready, or R to replay.',
    ]);
    // The prompt is sent only after the last bell of the pattern has played
    const lastBell = events.findIndex((e) => e.kind === 'caption' && e.text === 'Bell 3 of 3');
    const prompt = events.findIndex((e) => e.kind === 'live' && e.text.includes('Press 1 when ready'));
    expect(lastBell).toBeGreaterThanOrEqual(0);
    expect(prompt).toBeGreaterThan(lastBell);

    await context.close();
  });

  it('(l) keys 1-3 are ignored for ~400 ms after the final strike; afterwards 1 works normally', async () => {
    const { context, page, press } = await openOrchard();
    const live = page.locator('#aria-live-announcer');
    const state = () =>
      page.evaluate(() => ({
        live: document.getElementById('aria-live-announcer')?.textContent,
        caption: document.getElementById('caption-display')?.textContent,
        logCount: document.querySelectorAll('#event-log .log-entry').length,
      }));

    await press('Digit1'); // Round 1 playback
    await press('Digit1', 200); // Round 1 input
    await press('Digit1');
    await press('Digit3');
    await press('Digit2', 100); // final strike (correct)
    const merged = await state();
    expect(merged.live).toContain('Bell 3 of 3. Pattern correct!');

    // Within 400 ms of the final strike: 1 changes nothing
    await startCollectors(page);
    await press('Digit1', 100);
    expect(await state()).toEqual(merged);
    expect(await liveValues(page)).toEqual([]);

    // After 400 ms the result step is in place and 1 works normally (begins Round 2)
    await page.waitForTimeout(400);
    expect(await page.locator('#room-title').textContent()).toBe('Round 1 Cleared: Azure Flame');
    await press('Digit1', 200);
    expect(await live.textContent()).toContain('Round 2: listen to 4 bells');

    // The ignored key press did not leak into the next attempt: first strike is bell 1 of 4
    await press('Digit1', 200); // Round 2 input
    await press('Digit2');
    expect(await page.locator('#caption-display').textContent()).toBe('Bell 1 of 4');
    expect(await live.textContent()).toBe('Bell 1 of 4');

    await context.close();
  });

  it('(m) after a final strike, the event log SPOKEN line matches the merged live-region text (correct, mismatch, victory)', async () => {
    const { context, page, press } = await openOrchard();
    const logEntries = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('#event-log .log-entry')].map((e) =>
          (e.textContent || '').replace(/^\[[^\]]*\] /, '')
        )
      );

    // Strikes all but the last key, then the final key; returns the live text, the new SPOKEN log lines, and all new log lines.
    const finalStrike = async (keys: string[]) => {
      for (const k of keys.slice(0, -1)) await press(k);
      const logStart = (await logEntries()).length;
      await startCollectors(page);
      await press(keys[keys.length - 1], 500);
      const liveSent = await liveValues(page);
      const newLogs = (await logEntries()).slice(logStart);
      const spoken = newLogs.filter((t) => t.startsWith('SPOKEN: '));
      return { liveSent, spoken, newLogs };
    };

    // Round 1 correct (1-3-2)
    await press('Digit1');
    await press('Digit1', 200);
    let r = await finalStrike(['Digit1', 'Digit3', 'Digit2']);
    expect(r.liveSent).toHaveLength(1);
    expect(r.liveSent[0]).toContain('Pattern correct!');
    expect(r.spoken).toEqual([`SPOKEN: ${r.liveSent[0]}`]);
    expect(r.newLogs.indexOf('Bell 3 of 3 rang.')).toBe(0);
    expect(r.newLogs.indexOf(`SPOKEN: ${r.liveSent[0]}`)).toBe(1);

    // Round 2 mismatch (1-1-1-1)
    await press('Digit1');
    await press('Digit1', 200);
    r = await finalStrike(['Digit1', 'Digit1', 'Digit1', 'Digit1']);
    expect(r.liveSent).toHaveLength(1);
    expect(r.liveSent[0]).toContain('Pattern incorrect');
    expect(r.spoken).toEqual([`SPOKEN: ${r.liveSent[0]}`]);
    expect(r.newLogs.indexOf('Bell 4 of 4 rang.')).toBe(0);
    expect(r.newLogs.indexOf(`SPOKEN: ${r.liveSent[0]}`)).toBe(1);

    // Recover Round 2 (2-1-3-2), then Round 3 victory (3-2-1-2-3)
    await press('Digit1');
    await press('Digit1', 200);
    for (const k of ['Digit2', 'Digit1', 'Digit3']) await press(k);
    await press('Digit2', 500);
    await press('Digit1');
    await press('Digit1', 200);
    r = await finalStrike(['Digit3', 'Digit2', 'Digit1', 'Digit2', 'Digit3']);
    expect(r.liveSent).toHaveLength(1);
    expect(r.liveSent[0]).toContain('Ritual complete!');
    expect(r.liveSent[0]).toContain('Press 1 to restart.');
    expect(r.spoken).toEqual([`SPOKEN: ${r.liveSent[0]}`]);
    expect(r.newLogs.indexOf('Bell 5 of 5 rang.')).toBe(0);
    expect(r.newLogs.indexOf(`SPOKEN: ${r.liveSent[0]}`)).toBe(1);

    await context.close();
  });

  it('(n) R is ignored during the ~400 ms post-final-strike window, and after a passed round R repeats the result instead of reopening the passed round', async () => {
    const { context, page, press } = await openOrchard();
    const live = page.locator('#aria-live-announcer');
    const state = () =>
      page.evaluate(() => ({
        live: document.getElementById('aria-live-announcer')?.textContent,
        caption: document.getElementById('caption-display')?.textContent,
        logCount: document.querySelectorAll('#event-log .log-entry').length,
        title: document.getElementById('room-title')?.textContent,
      }));

    // Round 1: pass (1-3-2)
    await press('Digit1'); // Round 1 playback
    await press('Digit1', 200); // Round 1 input
    await press('Digit1');
    await press('Digit3');
    await press('Digit2', 100); // final strike (correct) — within the 400 ms window
    const mergedR1 = await state();
    expect(mergedR1.live).toContain('Bell 3 of 3. Pattern correct!');
    expect(mergedR1.live).toContain('Press 1 to begin Round 2.');

    // Pressing R within 400 ms of the final strike is ignored completely
    await startCollectors(page);
    await press('KeyR', 100);
    expect(await state()).toEqual(mergedR1);
    expect(await liveValues(page)).toEqual([]);

    // Wait for the 400 ms transition to round1_success
    await page.waitForTimeout(400);
    expect(await page.locator('#room-title').textContent()).toBe('Round 1 Cleared: Azure Flame');

    // Pressing R on round1_success repeats the result announcement and stays on round1_success
    await clearLiveValues(page);
    await press('KeyR', 150);
    expect(await page.locator('#room-title').textContent()).toBe('Round 1 Cleared: Azure Flame');
    expect(await live.textContent()).toBe(mergedR1.live);
    expect(await liveValues(page)).toEqual([mergedR1.live]);

    // Advance to Round 2 and pass it (2-1-3-2)
    await press('Digit1'); // Round 2 playback
    await press('Digit1', 200); // Round 2 input
    for (const k of ['Digit2', 'Digit1', 'Digit3']) await press(k);
    await press('Digit2', 100); // final strike of Round 2
    const mergedR2 = (await live.textContent()) || '';
    expect(mergedR2).toContain('Pattern correct!');
    expect(mergedR2).toContain('Press 1 to begin Round 3.');

    // Pressing R within 400 ms of Round 2's final strike does not reopen Round 2
    await press('KeyR', 100);
    await page.waitForTimeout(400);
    expect(await page.locator('#room-title').textContent()).toBe('Round 2 Cleared: Ethereal Flame Spreads');

    // Pressing R after Round 2 passed repeats the Round 2 result and never reopens Round 2
    await startCollectors(page);
    await press('KeyR', 150);
    expect(await page.locator('#room-title').textContent()).toBe('Round 2 Cleared: Ethereal Flame Spreads');
    expect(await live.textContent()).toBe(mergedR2);
    expect(await liveValues(page)).toEqual([mergedR2]);

    // Pressing 1 advances cleanly to Round 3 playback
    await press('Digit1', 200);
    expect(await live.textContent()).toContain('Round 3: listen to 5 bells');

    await context.close();
  });
});
