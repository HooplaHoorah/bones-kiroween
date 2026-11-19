// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { chromium, Browser } from 'playwright';
import { createServer, ViteDevServer } from 'vite';
import { AxeBuilder } from '@axe-core/playwright';
import path from 'path';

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

    // Advance to Round 1 playback: Press 1
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Round 1 pattern');
    expect(await liveAnnouncer.textContent()).toContain('low, high, middle');

    // Advance to pattern input: Press 1
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Enter the 3-bell sequence: low, high, middle');

    // Strike sequence: 1 (Low Bell) -> 3 (High Bell) -> 2 (Middle Bell)
    // Every strike has spoken and caption equivalent with pitch words ("low", "middle", "high")
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('Low Bell');
    expect(await captionDisplay.textContent()).toContain('low');
    expect(await liveAnnouncer.textContent()).toContain('low');

    await page.keyboard.press('Digit3');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('High Bell');
    expect(await captionDisplay.textContent()).toContain('high');
    expect(await liveAnnouncer.textContent()).toContain('high');

    await page.keyboard.press('Digit2');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('Middle Bell');
    expect(await captionDisplay.textContent()).toContain('middle');
    expect(await liveAnnouncer.textContent()).toContain('middle');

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

  it('(f) Bone Orchard: R repeats the pattern with spoken + captioned pitch words, L describes the round, rounds 2-3 with a recoverable mistake and victory', async () => {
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
    expect(patternText).toContain('Round 1 pattern: low, high, middle');
    // Captions name every bell with its pitch word during playback
    await captionHas('Low Bell (low)');
    await captionHas('High Bell (high)');
    await captionHas('Middle Bell (middle)');
    // After playback the caption summarises the whole pattern with pitch words
    await captionHas('Round 1 pattern complete: Low Bell (low), High Bell (high), Middle Bell (middle)');
    // L describes the round and its controls
    await press('KeyL');
    expect(await live.textContent()).toContain('Round 1 of 3 pattern playback');
    expect(await live.textContent()).toContain('Press M to mute');

    // R repeats the pattern (not L's description), twice in a row, same text both times
    await press('KeyR');
    expect(await live.textContent()).toBe(patternText);
    await captionHas('Low Bell (low)');
    await press('KeyR');
    expect(await live.textContent()).toBe(patternText);
    await captionHas('Middle Bell (middle)');

    // Round 1: enter 1-3-2
    await press('Digit1');
    for (const k of ['Digit1', 'Digit3', 'Digit2']) await press(k, 100);
    await page.waitForTimeout(500);
    expect(await live.textContent()).toContain('Press 1 to begin Round 2');

    // Round 2: 4 bells, first attempt wrong, recover, then correct (2-1-3-2)
    await press('Digit1');
    expect(await live.textContent()).toContain('Round 2 pattern: middle, low, high, middle');
    await press('Digit1');
    for (const k of ['Digit1', 'Digit1', 'Digit1']) await press(k, 100);
    expect(await caption.textContent()).toContain('[3 of 4]');
    await press('Digit1', 600);
    expect(await live.textContent()).toContain('Pattern incorrect');
    await press('Digit1'); // retry -> playback
    expect(await live.textContent()).toContain('Round 2 pattern');
    await press('Digit1'); // -> input
    for (const k of ['Digit2', 'Digit1', 'Digit3', 'Digit2']) await press(k, 100);
    await page.waitForTimeout(500);
    expect(await live.textContent()).toContain('Azure flame spreads');

    // Round 3: 5 bells (3-2-1-2-3) -> final victory
    await press('Digit1');
    expect(await live.textContent()).toContain('Round 3 pattern: high, middle, low, middle, high');
    await press('Digit1');
    for (const k of ['Digit3', 'Digit2', 'Digit1', 'Digit2', 'Digit3']) await press(k, 100);
    await page.waitForTimeout(500);
    expect(await live.textContent()).toContain('Ritual complete!');
    expect(await live.textContent()).toContain('You have mastered the Bone Orchard');

    // Focus never left the application container
    expect(await gameSection.evaluate((el) => el === document.activeElement)).toBe(true);

    await context.close();
  });
});
