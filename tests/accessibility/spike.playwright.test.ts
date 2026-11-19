// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { chromium, Browser, Page } from 'playwright';
import { createServer, ViteDevServer } from 'vite';
import { AxeBuilder } from '@axe-core/playwright';
import path from 'path';

describe('Playwright End-to-End Keyboard Tests (real Chromium)', () => {
  let echoServer: ViteDevServer;
  let orchardServer: ViteDevServer;
  let browser: Browser;
  let echoUrl: string;
  let orchardUrl: string;

  beforeAll(async () => {
    // Start Vite dev server for Echo Manor
    echoServer = await createServer({
      configFile: path.resolve(__dirname, '../../apps/echo-manor/vite.config.ts'),
      root: path.resolve(__dirname, '../../apps/echo-manor'),
      server: { port: 5180 },
    });
    await echoServer.listen();
    echoUrl = 'http://localhost:5180';

    // Start Vite dev server for Bone Orchard
    orchardServer = await createServer({
      configFile: path.resolve(__dirname, '../../apps/bone-orchard/vite.config.ts'),
      root: path.resolve(__dirname, '../../apps/bone-orchard'),
      server: { port: 5181 },
    });
    await orchardServer.listen();
    orchardUrl = 'http://localhost:5181';

    browser = await chromium.launch({ headless: true });
  }, 35000);

  afterAll(async () => {
    await browser?.close();
    await echoServer?.close();
    await orchardServer?.close();
  });

  it('Echo Manor: (a) Begin focused at load, (b) container focused after Begin, (c) full run through Room 2 escape', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(echoUrl);

    // Initial axe check on start screen
    const initialAxe = await new AxeBuilder({ page }).analyze();
    const criticalViolations = initialAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);

    const liveAnnouncer = page.locator('#aria-live-announcer');
    const captionDisplay = page.locator('#caption-display');
    const muteBtn = page.locator('#mute-btn');
    const startBtn = page.locator('#start-btn');
    const gameSection = page.locator('#game-section');

    // (a) Verify Begin button has focus on fresh page load
    expect(await startBtn.evaluate((el) => el === document.activeElement)).toBe(true);

    // (b) Keyboard Start: press Enter on Start button
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    // (b) Verify application container has focus after Begin and has role="application"
    expect(await gameSection.evaluate((el) => el === document.activeElement)).toBe(true);
    expect(await gameSection.getAttribute('role')).toBe('application');

    // Room 1 introduction announcement
    expect(await captionDisplay.textContent()).toContain('You wake on cold stone tiles');
    expect(await captionDisplay.textContent()).toContain('A key glints to your left');
    expect(await liveAnnouncer.textContent()).toContain('A key glints to your left');

    // 2. Wrong Door First: Press 1 ('Try to open the oak door')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('door is locked tight');
    expect(await captionDisplay.textContent()).toContain('To your left, the silver key continues to glint');
    expect(await liveAnnouncer.textContent()).toContain('door is locked tight');
    const lockedSpokenText = await liveAnnouncer.textContent();

    // 3. Repeat Last: Press R (verbatim repeat)
    await page.keyboard.press('KeyR');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toBe(lockedSpokenText);

    // 3b. Look Around: Press L (speaks room description and available choices)
    await page.keyboard.press('KeyL');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Available choices:');
    expect(await liveAnnouncer.textContent()).toContain('Pick up the key to your left');

    // 4. Pick up the key: Press 1 ('Pick up the key to your left')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('You reach down to your left and grasp the cold silver key');
    expect(await liveAnnouncer.textContent()).toContain('Key acquired. A heavy wooden door stands before you');

    // 5. Open the door with key: Press 1 ('Insert the key and open the door')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('The key slides into the lock and turns with a resonant click');
    expect(await liveAnnouncer.textContent()).toContain('You escaped the first room');

    // 6. Enter Room 2 (The Whispering Gallery): Press 1
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('Faded portraits line an arched gallery');
    expect(await liveAnnouncer.textContent()).toContain('Whispering Gallery');
    expect(await liveAnnouncer.textContent()).toContain('right');

    // 7. Room 2 Wrong Choice Consequence: Press 1 ('Pull the dangling center rope')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('loose stone collapses from the ceiling');
    expect(await liveAnnouncer.textContent()).toContain('collapses with a crash');

    // 8. Room 2 Puzzle Solution: Press 1 ('Reach right and lift the iron latch')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('lift the heavy iron latch');
    expect(await liveAnnouncer.textContent()).toContain('release the latch to your right');

    // (c) 9. Final Room 2 Escape: Press 1 ('Step through the archway into the moonlit courtyard')
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('Cold autumn wind fills your lungs');
    expect(await liveAnnouncer.textContent()).toContain('You have escaped Echo Manor');

    // 10. Test Muted Mode: Press M
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(200);
    expect(await muteBtn.getAttribute('aria-pressed')).toBe('true');
    expect(await liveAnnouncer.textContent()).toContain('Audio cues muted');

    // Toggle mute off: Press M
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(200);
    expect(await muteBtn.getAttribute('aria-pressed')).toBe('false');
    expect(await liveAnnouncer.textContent()).toContain('Audio cues unmuted');

    // 11. Restart: Press X (Restart Game)
    await page.keyboard.press('KeyX');
    await page.waitForTimeout(200);
    expect(await captionDisplay.textContent()).toContain('You wake on cold stone tiles');
    expect(await captionDisplay.textContent()).toContain('A key glints to your left');
    expect(await liveAnnouncer.textContent()).toContain('A key glints to your left');

    // Final axe check in game screen
    const gameAxe = await new AxeBuilder({ page }).analyze();
    const gameViolations = gameAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(gameViolations).toEqual([]);

    await context.close();
  });

  it('Bone Orchard: (a) Begin focused at load, (b) container focused after Begin, (d) round 1 completed by keyboard', async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(orchardUrl);

    // Initial axe check on start screen
    const initialAxe = await new AxeBuilder({ page }).analyze();
    const criticalViolations = initialAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);

    const liveAnnouncer = page.locator('#aria-live-announcer');
    const captionDisplay = page.locator('#caption-display');
    const startBtn = page.locator('#start-btn');
    const gameSection = page.locator('#game-section');

    // (a) Verify Begin button has focus on fresh load
    expect(await startBtn.evaluate((el) => el === document.activeElement)).toBe(true);

    // (b) Keyboard Start: press Enter on Start button
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    // (b) Verify application container has focus after Begin and has role="application"
    expect(await gameSection.evaluate((el) => el === document.activeElement)).toBe(true);
    expect(await gameSection.getAttribute('role')).toBe('application');

    // Verify Orchard intro
    expect(await captionDisplay.textContent()).toContain('Three ancient spirit bells');
    expect(await liveAnnouncer.textContent()).toContain('Bone Orchard');

    // (d) Advance to Round 1 playback: Press 1
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Round 1 pattern');

    // Advance to pattern input: Press 1
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(200);
    expect(await liveAnnouncer.textContent()).toContain('Enter the 3-bell sequence');

    // Strike sequence: 1 (Low Bell) -> 3 (High Bell) -> 2 (Mid Bell)
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('Low Bell');

    await page.keyboard.press('Digit3');
    await page.waitForTimeout(100);
    expect(await captionDisplay.textContent()).toContain('High Bell');

    await page.keyboard.press('Digit2');
    await page.waitForTimeout(600); // Allow evaluation timeout

    // Verify Round 1 cleared announcement
    expect(await captionDisplay.textContent()).toContain('azure flame');
    expect(await liveAnnouncer.textContent()).toContain('azure flame');

    // Final axe check in game screen
    const gameAxe = await new AxeBuilder({ page }).analyze();
    const gameViolations = gameAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(gameViolations).toEqual([]);

    await context.close();
  });
});
