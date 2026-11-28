// Capture the screenshots: serve game/ on a loopback port, open each scene in shots.json with
// Playwright at 1280x720, and save the rendered canvas frame into screenshots/. The scenes are the
// game's own deterministic ?shot= renderings, so a capture never depends on hand-play.
// Run with: node scripts/capture.mjs
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const gameDir = resolve(here, 'game');
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameDir, pathname));
  if (file !== gameDir && !file.startsWith(gameDir + sep)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  try {
    if (!statSync(file).isFile()) throw new Error('not a file');
  } catch {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(response);
});

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    // The tool image installs Playwright under its global test runner.
    const candidates = [
      join(process.env.APPDATA ?? '', 'npm/node_modules/@playwright/test/node_modules/playwright/index.mjs'),
      join(process.env.LOCALAPPDATA ?? '', 'npm-cache/_npx/playwright/node_modules/playwright/index.mjs'),
    ];
    for (const candidate of candidates) {
      if (existsSync(candidate)) return import(pathToFileURL(candidate).href);
    }
    throw new Error('playwright not found');
  }
}

/** Width and height from a PNG or JPEG header, so the gate is checked on the real bytes. */
function imageSize(buffer) {
  if (buffer[0] === 0x89 && buffer.toString('ascii', 1, 4) === 'PNG') {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return { width: 0, height: 0 };
}

mkdirSync(join(here, 'screenshots'), { recursive: true });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const consoleErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => consoleErrors.push(String(error)));

for (const shot of shots) {
  await page.goto(`http://127.0.0.1:${port}/?${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 15000 });
  const type = shot.name.endsWith('.png') ? 'png' : 'jpeg';
  const buffer = await page.screenshot({ type, ...(type === 'jpeg' ? { quality: 92 } : {}) });
  writeFileSync(join(here, 'screenshots', shot.name), buffer);
  const size = imageSize(buffer);
  console.log(`${shot.name}: ${size.width}x${size.height}, ${buffer.length} bytes`);
}

await browser.close();
server.close();
if (consoleErrors.length > 0) {
  console.error('page errors:');
  for (const error of consoleErrors) console.error(`  ${error}`);
  process.exitCode = 1;
}
