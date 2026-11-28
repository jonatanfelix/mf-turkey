// One runnable check: drives the real page with the keyboard through title → play → pause →
// caught → restart, then runs the world's kitchen for a while to prove the farmer's knife throw
// fires and can be ducked. Run with: node scripts/e2e.mjs
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const gameDir = resolve(here, 'game');
const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = resolve(join(gameDir, path));
  if (!file.startsWith(gameDir + sep)) return response.writeHead(403).end();
  try {
    if (!statSync(file).isFile()) throw new Error('not a file');
  } catch {
    return response.writeHead(404).end();
  }
  response.writeHead(200, { 'content-type': extname(file) === '.js' ? 'text/javascript' : extname(file) === '.css' ? 'text/css' : 'text/html' });
  createReadStream(file).pipe(response);
});

const { chromium } = await import(
  pathToFileURL(join(process.env.APPDATA, 'npm/node_modules/@playwright/test/node_modules/playwright/index.mjs')).href
);
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});

const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
}
const status = () => page.evaluate(() => document.getElementById('status').textContent);

await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForTimeout(250);
check('title status', (await status()).startsWith('Turkey Run'), await status());
await page.keyboard.press('Enter');
await page.waitForTimeout(500);
check('Enter starts the run', (await status()).startsWith('Stage 1'), await status());
await page.keyboard.down('ArrowUp');
await page.waitForTimeout(100);
await page.keyboard.up('ArrowUp');
check('jump lifts the turkey', await page.evaluate(() => !window.__turkey.state.turkey.onGround));
await page.keyboard.press('KeyP');
await page.waitForTimeout(150);
check('P pauses', (await status()) === 'Paused.');
await page.keyboard.press('KeyP');
await page.waitForTimeout(150);
check('P resumes', (await status()) === 'Playing.');
await page.evaluate(() => {
  window.__turkey.state.gap = 20;
});
await page.waitForTimeout(250);
check('caught shows the end screen', (await status()).startsWith('Caught.'), await status());
await page.keyboard.press('Space');
await page.waitForTimeout(400);
check('Space restarts', (await status()).startsWith('Stage 1'), await status());
await page.keyboard.press('KeyM');
await page.waitForTimeout(100);
check('M mutes', (await status()) === 'Sound off.');

// The kitchen, stepped directly: the farmer must throw knives and a ducking turkey must survive them.
await page.goto(`http://127.0.0.1:${server.address().port}/?shot=title&seed=3`);
await page.waitForFunction(() => window.__shotReady === true);
const kitchen = await page.evaluate(() => {
  const { world, state } = window.__turkey;
  world.reset();
  state.stageIndex = 2;
  state.stageStart = 13200;
  state.distance = 13800;
  state.meters = 1380;
  state.gap = 200;
  state.nextHazardX = state.distance + 700;
  state.nextCoverX = state.distance + 900;
  let thrown = 0;
  let knifeHits = 0;
  let seen = 0;
  for (let step = 0; step < 60 * 12; step += 1) {
    const turkey = state.turkey;
    const left = state.distance;
    let jump = false;
    let duck = false;
    for (const hazard of state.obstacles) {
      if (hazard.kind === 'cover') continue;
      const front = hazard.x - left;
      const back = hazard.x + hazard.w - left;
      if (hazard.kind === 'low' && front > 40 && front < 150 && turkey.onGround) jump = true;
      if (hazard.kind === 'high' && back > -40 && front < 120) duck = true;
    }
    for (const knife of state.knives) {
      const front = knife.x - left;
      if (front > -180 && front < 280) duck = true;
    }
    const before = state.knives.length;
    world.step(1 / 60, { jumpPressed: jump, jump: jump || !turkey.onGround, duck });
    if (state.knives.length > before) thrown += 1;
    seen = Math.max(seen, state.knives.length);
    if (state.lastHit === 'knife') knifeHits += 1;
    if (state.caught) break;
  }
  return { thrown, seen, knifeHits, caught: state.caught, meters: state.meters };
});
check('kitchen throws knives', kitchen.thrown > 0, JSON.stringify(kitchen));
check('knife duck keeps the turkey alive in this run', kitchen.knifeHits <= 1, JSON.stringify(kitchen));

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
server.close();
const failed = checks.filter((entry) => !entry.ok);
if (failed.length > 0) {
  console.error(`${failed.length} check(s) failed`);
  process.exitCode = 1;
}
