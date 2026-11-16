import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';

async function run() {
  const videoDir = path.resolve(__dirname, '../video-temp');
  if (!fs.existsSync(videoDir)) {
    fs.mkdirSync(videoDir, { recursive: true });
  }

  // Start a local http server on port 5173 serving apps/echo-manor/dist
  const preview = spawn('npx', ['vite', 'preview', '--port', '5173', '--strictPort'], {
    cwd: path.resolve(__dirname, '../apps/echo-manor'),
    shell: true,
  });

  // Wait 3 seconds for server to start
  await new Promise((r) => setTimeout(r, 3000));

  console.log('Launching Chrome with Playwright for 60s recording...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false, // Visible headed Chrome so screen reader & audio work
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1280,800',
      '--force-renderer-accessibility', // Expose complete accessibility tree to Windows & NVDA
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: {
      dir: videoDir,
      size: { width: 1280, height: 800 },
    },
  });

  const page = await context.newPage();
  await page.goto('http://localhost:5173');

  console.log('Page loaded. Waiting 5s on start screen...');
  await page.waitForTimeout(5000);

  // Pure keyboard interaction: press Enter on the focused Start button
  console.log('Pressing Enter to start game...');
  await page.keyboard.press('Enter');

  // Let room description and left-panned audio cue play
  console.log('Room 1 started. Listening to room description and left-panned cue...');
  await page.waitForTimeout(10000);

  // Press R to repeat the last announcement (verifying contract rule 4)
  console.log('Pressing R to verify repeat announcement contract...');
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(8000);

  // Press 1 to pick up the key
  console.log('Pressing 1 to pick up key...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(10000);

  // Press 1 to open the door with the key
  console.log('Pressing 1 to open door...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(12000);

  // Inspect event log via keyboard (Tab and ArrowDown)
  console.log('Navigating event log via keyboard...');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(15000);

  console.log('Closing page to finalize video recording...');
  await page.close();
  await context.close();
  await browser.close();

  preview.kill();

  // Find the recorded video file
  const files = fs.readdirSync(videoDir).filter((f) => f.endsWith('.webm'));
  if (files.length > 0) {
    const recordedPath = path.join(videoDir, files[0]);
    console.log('Recorded video at:', recordedPath);
    return recordedPath;
  }
  throw new Error('No recorded video found');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
