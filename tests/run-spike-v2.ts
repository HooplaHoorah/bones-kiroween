import { chromium } from 'playwright';

async function run() {
  console.log('Connecting to browser for NVDA walkthrough...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1280,800',
      '--force-renderer-accessibility',
    ],
  });

  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });

  await page.goto('http://localhost:5173');
  console.log('Echo Manor loaded. Showing initial screen...');
  await page.waitForTimeout(5000);

  // 1. Keyboard start
  console.log('Starting game via Enter key...');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(8000);

  // 2. Wrong door attempt (Option 1: Try to open the oak door)
  console.log('Testing wrong door first (Option 1)...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(7000);

  // 3. Repeat last announcement (Key R)
  console.log('Testing Repeat announcement (R)...');
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(7000);

  // 4. Pick up key (Option 1: Pick up key to your left)
  console.log('Picking up key (Option 1)...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(8000);

  // 5. Open door with key (Option 1: Insert key and open door)
  console.log('Opening door with key (Option 1)...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(9000);

  // 6. Test Mute mode (Key M)
  console.log('Testing Mute mode (M)...');
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(4000);

  // 7. Restart game (Key X)
  console.log('Testing Restart game (X)...');
  await page.keyboard.press('KeyX');
  await page.waitForTimeout(8000);

  console.log('Spike walkthrough complete. Closing browser...');
  await browser.close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
