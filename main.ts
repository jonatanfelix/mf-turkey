// Hand-in entry point (Node 22+, standard library only): stage game/ and screenshots/ into the
// output directory, then write the dossier the judge reads. The dossier bytes come from the
// vendored make.fun library, which this file only calls.

import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const REPO = fileURLToPath(new URL('.', import.meta.url));
const GAME_SRC = join(REPO, 'game');
const SHOTS_SRC = join(REPO, 'screenshots');
const INDEX_SRC = join(GAME_SRC, 'index.html');

// The scorer's caps. text_max_bytes shapes the dossier; the others make us refuse an entry the
// scorer would refuse too.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** True when `path` exists and the lstat-style check says it is a file. */
function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** True when `path` exists and is a directory. */
function isDir(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Replace `to` with a fresh copy of `from`, so a reused output directory cannot keep stale files. */
function mirror(from: string, to: string): void {
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

/** Validate the source tree, copy it into `out`, and return the dossier bytes written there. */
function build(out: string): Uint8Array {
  if (!isFile(INDEX_SRC)) {
    throw new Error(`refusing to build: game/index.html is missing or not a file at ${INDEX_SRC}`);
  }
  if (!isDir(SHOTS_SRC)) {
    throw new Error(`refusing to build: screenshots/ is missing at ${SHOTS_SRC}`);
  }
  mkdirSync(out, { recursive: true });
  mirror(GAME_SRC, join(out, 'game'));
  mirror(SHOTS_SRC, join(out, 'screenshots'));
  const dossier = buildDossier(out, CAPS);
  writeFileSync(join(out, 'dossier.json'), dossier);
  return dossier;
}

function main(): void {
  const out = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
  const dossier = build(out);
  console.log(`main.ts: copied game/ and screenshots/ to ${out}, wrote dossier.json (${dossier.length} bytes)`);
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    const limit = err.limit === null ? '' : ` [cap: ${err.limit}]`;
    console.error(`main.ts: no dossier.json written: ${err.message}${limit}`);
  } else {
    console.error(`main.ts: ${err instanceof Error ? err.message : String(err)}`);
  }
  process.exitCode = 1;
}
