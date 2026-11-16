import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';

async function connectObsWs(port = 4455): Promise<{
  startRecord: () => Promise<void>;
  stopRecord: () => Promise<string>;
  close: () => void;
}> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    let reqCounter = 0;
    const pendingRequests = new Map<string, { resolve: (val: any) => void; reject: (err: any) => void }>();
    let identified = false;

    ws.onopen = () => {
      console.log('Connected to OBS WebSocket.');
    };

    ws.onerror = (err) => {
      console.error('OBS WS error:', err);
      if (!identified) reject(err);
    };

    ws.onclose = (event) => {
      if (!identified) reject(new Error(`OBS WS closed: code ${event.code}`));
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.op === 0) {
        console.log('OBS Hello received, sending Identify...');
        ws.send(JSON.stringify({ op: 1, d: { rpcVersion: 1 } }));
      } else if (msg.op === 2) {
        console.log('OBS Identified successfully!');
        identified = true;
        resolve({
          startRecord: () => {
            return new Promise((res, rej) => {
              const reqId = `req-${++reqCounter}`;
              pendingRequests.set(reqId, { resolve: res, reject: rej });
              ws.send(
                JSON.stringify({
                  op: 6,
                  d: {
                    requestType: 'StartRecord',
                    requestId: reqId,
                  },
                })
              );
            });
          },
          stopRecord: () => {
            return new Promise((res, rej) => {
              const reqId = `req-${++reqCounter}`;
              pendingRequests.set(reqId, {
                resolve: (data) => res(data?.outputPath || ''),
                reject: rej,
              });
              ws.send(
                JSON.stringify({
                  op: 6,
                  d: {
                    requestType: 'StopRecord',
                    requestId: reqId,
                  },
                })
              );
            });
          },
          close: () => {
            ws.close();
          },
        });
      } else if (msg.op === 7) {
        const p = pendingRequests.get(msg.d.requestId);
        if (p) {
          pendingRequests.delete(msg.d.requestId);
          if (msg.d.requestStatus.result) {
            p.resolve(msg.d.responseData);
          } else {
            p.reject(new Error(msg.d.requestStatus.comment || 'OBS request failed'));
          }
        }
      }
    };
  });
}

async function run() {
  console.log('Connecting to OBS WebSocket...');
  const obs = await connectObsWs(4455);

  console.log('Starting OBS recording (capturing full desktop + desktop audio)...');
  await obs.startRecord();
  console.log('OBS recording started!');

  // Launch Chrome for the keyboard walkthrough
  console.log('Launching Chrome for Spike playthrough...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1280,820',
      '--force-renderer-accessibility',
    ],
  });

  const page = await browser.newPage({
    viewport: { width: 1280, height: 820 },
  });

  console.log('Navigating to http://localhost:5173...');
  await page.goto('http://localhost:5173');
  console.log('Page loaded. Holding on title screen...');
  await page.waitForTimeout(4000);

  // 1. Keyboard Start
  console.log('[1/8] Starting game via Enter key...');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(9000);

  // 2. Wrong Door Attempt
  console.log('[2/8] Pressing 1 for Wrong Door First (Try to open oak door)...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(8000);

  // 3. Repeat Last Announcement
  console.log('[3/8] Pressing R to verify Repeat Announcement contract...');
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(7000);

  // 4. Pick up the key
  console.log('[4/8] Pressing 1 to pick up key to your left...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(9000);

  // 5. Open the door with the key
  console.log('[5/8] Pressing 1 to open door and escape...');
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(9000);

  // 6. Repeat victory announcement
  console.log('[6/8] Pressing R to repeat victory announcement...');
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(7000);

  // 7. Test Muted Mode
  console.log('[7/8] Pressing M to toggle Mute mode...');
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(4000);
  console.log('Pressing M again to unmute...');
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(4000);

  // 8. Restart game
  console.log('[8/8] Pressing X to restart game cleanly...');
  await page.keyboard.press('KeyX');
  await page.waitForTimeout(8000);

  console.log('Walkthrough completed. Closing browser...');
  await page.close();
  await browser.close();

  // Stop OBS recording
  console.log('Stopping OBS recording...');
  const recordedPath = await obs.stopRecord();
  console.log('OBS recording stopped! Output path reported:', recordedPath);
  obs.close();

  // Wait 4 seconds for file flush
  await new Promise((r) => setTimeout(r, 4000));

  const targetDir = 'C:\\Users\\Owner\\Dropbox\\AIPEX INDUSTRIES\\AIPEX Hackathons #2\\BONES - Kiroween 2026 - DevPost\\Spike';
  const targetPath = path.join(targetDir, 'Echo-Manor-NVDA-Spike-v2.mp4');

  if (recordedPath && fs.existsSync(recordedPath)) {
    if (path.resolve(recordedPath) !== path.resolve(targetPath)) {
      console.log(`Copying recorded file from ${recordedPath} to ${targetPath}...`);
      fs.copyFileSync(recordedPath, targetPath);
    }
  } else {
    // Find newest mp4 in targetDir
    const files = fs.readdirSync(targetDir)
      .filter((f) => f.endsWith('.mp4'))
      .map((f) => ({ f, mtime: fs.statSync(path.join(targetDir, f)).mtime }))
      .sort((a, b) => b.mtime.getTime() - a.mtime.getTime());
    if (files.length > 0) {
      console.log('Latest mp4 found in Spike folder:', files[0].f);
      const latestPath = path.join(targetDir, files[0].f);
      if (path.resolve(latestPath) !== path.resolve(targetPath)) {
        fs.copyFileSync(latestPath, targetPath);
      }
    }
  }

  if (fs.existsSync(targetPath)) {
    const stat = fs.statSync(targetPath);
    console.log(`Successfully verified ${targetPath} (${stat.size} bytes)`);
  } else {
    console.error('Warning: targetPath does not exist:', targetPath);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
