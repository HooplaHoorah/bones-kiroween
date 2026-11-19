// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { chromium, Browser, Page } from 'playwright';
import { createServer, ViteDevServer } from 'vite';
import { AxeBuilder } from '@axe-core/playwright';
import path from 'path';

describe('Echo Manor Complete Playwright Spike Keyboard Flow', () => {
  let server: ViteDevServer;
  let browser: Browser;
  let page: Page;
  let serverUrl: string;

  beforeAll(async () => {
    // Start Vite dev server for Echo Manor
    server = await createServer({
      configFile: path.resolve(__dirname, '../../apps/echo-manor/vite.config.ts'),
      root: path.resolve(__dirname, '../../apps/echo-manor'),
      server: { port: 5180 },
    });
    await server.listen();
    serverUrl = 'http://localhost:5180';

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    page = await context.newPage();
  }, 30000);

  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });

  it('runs complete keyboard spike: wrong door -> repeat -> key -> door -> escape -> mute -> restart', async () => {
    await page.goto(serverUrl);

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

    // Item 1 Check: Verify Begin button has focus on page load
    expect(await startBtn.evaluate((el) => el === document.activeElement)).toBe(true);

    // 1. Keyboard Start: press Enter on Start button
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);

    // Item 1 Check: Verify application container has focus after Begin and has role="application"
    expect(await gameSection.evaluate((el) => el === document.activeElement)).toBe(true);
    expect(await gameSection.getAttribute('role')).toBe('application');

    // Verify room 1 introduction announcement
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

    // 9. Final Room 2 Escape: Press 1 ('Step through the archway into the moonlit courtyard')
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

    // 8. Run final axe accessibility audit in game screen
    const gameAxe = await new AxeBuilder({ page }).analyze();
    const gameCritical = gameAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(gameCritical).toEqual([]);
  }, 45000);
});
