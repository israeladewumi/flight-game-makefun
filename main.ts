// Updraft Ledger — hand-in script for the make.fun flight-game bounty.
//
// The game itself lives in game/ as plain static files (index.html plus its
// ES modules, no network requests), so this file has one narrow job: stage
// the entry where the grader expects it and write the dossier the judge
// reads.
//
// What a run does, in order:
//   1. copy game/ and screenshots/ from beside this file into the output
//      folder (/output in the grader; MAKEFUN_OUTPUT_DIR for a local run);
//   2. ask the vendored make.fun library to summarise that staged copy as
//      dossier.json, under the scorer's caps declared below;
//   3. print a short hand-in summary so a local run shows what was staged.
//
// If the dossier builder refuses the entry, the report at the bottom of this
// file lists every cap or rule the staged copy breaks, not just the first
// one the builder happened to meet.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const ENTRY_TITLE = 'UPDRAFT LEDGER: dive to charge, climb to spend, land to bank';
// Today's daily (opened 20 Dec 2026 12:00Z): same verified game, re-staged
// for this round with the landing shot moved closer to the strip so the
// runway reads at contact-sheet size.
const ENTRY_SLUG = 'best-flight-game-20261220-1200';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored here so a local run refuses exactly what the
// scorer would refuse. Only text_max_bytes shapes the dossier bytes; the
// rest are guard rails: at most 4 screenshots of 256 KiB each, at most 993
// entries and 48 MiB under game/, and no game/ path longer than 1000 bytes.
const SCORER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Count the plain files anywhere under a directory (0 if it is absent). */
function countFilesUnder(dir: string): number {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFilesUnder(join(dir, entry.name)) : 1;
  }
  return total;
}

/** Screenshot names in cover-first order; dotfiles never count as shots. */
function screenshotNames(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

/** One-glance receipt for a local run: what was staged, and where. */
function logHandInSummary(stagedDir: string, dossierBytes: number): void {
  const shots = screenshotNames(join(stagedDir, 'screenshots'));
  console.log(ENTRY_TITLE);
  console.log(`  bounty:      ${ENTRY_SLUG}`);
  console.log(`  game files:  ${countFilesUnder(join(stagedDir, 'game'))} copied to ${join(stagedDir, 'game')}`);
  const cover = shots.length > 0 ? `, cover ${shots[0]}` : '';
  console.log(`  screenshots: ${shots.length} (${shots.join(', ') || 'none'}${cover})`);
  console.log(`  dossier:     ${join(stagedDir, 'dossier.json')} (${dossierBytes} bytes)`);
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(entryDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsSource = join(entryDir, 'screenshots');
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
  }

  try {
    const dossier = buildDossier(outputDir, SCORER_CAPS);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    logHandInSummary(outputDir, Buffer.byteLength(dossier));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // The grader keeps a run's output from you, so this report is read on a
    // local run before submitting: every refusal at once, path and cap.
    console.error(refusalReport(outputDir, SCORER_CAPS, err));
    process.exitCode = 1;
  }
}

// ---- refusal report --------------------------------------------------------
// buildDossier stops at the first problem it meets. For a local fix-up loop
// that is slow going, so the two walks below re-check the staged copy
// against the same caps and rules and report everything wrong in one pass.
// They only read directory listings, file sizes, and each screenshot's first
// eight bytes, so they stay cheap even on a large game/ tree.

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SHOT_NAME_OK = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function isPlainDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readListing(path: string, shownAs: string, problems: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shownAs} cannot be read`);
    return [];
  }
}

function gameTreeProblems(stagedDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (value: number): string => value.toLocaleString('en-US');
  const gameDir = join(stagedDir, 'game');
  if (!isPlainDirectory(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory (it holds the static files, index.html at its root)');
    return problems;
  }
  const entryCap = caps.game_max_files ?? Infinity;
  const byteCap = caps.game_max_bytes ?? Infinity;
  const pathCap = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  const files: { rel: string; bytes: number }[] = [];
  const folders = new Set<string>();
  const overlongPaths: string[] = [];
  const entriesPerTopFolder = new Map<string, number>();
  let entryCount = 0;

  const pending = [''];
  while (pending.length > 0) {
    const relDir = pending.pop()!;
    const shownDir = relDir === '' ? 'game/' : `game/${relDir}/`;
    const listing = readListing(relDir === '' ? gameDir : join(gameDir, relDir), shownDir, problems);
    for (const entry of listing) {
      const rel = relDir === '' ? entry.name : `${relDir}/${entry.name}`;
      const relBytes = Buffer.byteLength(rel);
      if (relBytes > pathCap) {
        overlongPaths.push(`dossier cap: game/${rel} is a path of ${fmt(relBytes)} bytes (max ${fmt(pathCap)})`);
      }
      entryCount += 1;
      const stats = lstatSync(join(gameDir, rel));
      if (stats.isDirectory()) {
        folders.add(rel);
        pending.push(rel);
      } else if (stats.isFile()) {
        files.push({ rel, bytes: stats.size });
      } else {
        problems.push(`dossier: game/${rel} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
      if (relDir !== '') {
        const top = rel.split('/')[0]!;
        entriesPerTopFolder.set(top, (entriesPerTopFolder.get(top) ?? 0) + 1);
      }
    }
  }

  problems.push(...overlongPaths.slice(0, 5));
  if (overlongPaths.length > 5) {
    problems.push(`dossier cap: ... and ${fmt(overlongPaths.length - 5)} more paths under game/ over ${fmt(pathCap)} bytes`);
  }
  if (entryCount > entryCap) {
    const busiest = [...entriesPerTopFolder]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([top, count]) => `game/${top}/ (${fmt(count)})`);
    const where = busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : '';
    problems.push(`dossier cap: game/ has ${fmt(entryCount)} files and directories (max ${fmt(entryCap)})${where}`);
  }
  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
  if (totalBytes > byteCap) {
    const largest = [...files]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3)
      .map((file) => `game/${file.rel} (${fmt(file.bytes)} bytes)`);
    problems.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(byteCap)}); the largest: ${largest.join(', ')}`);
  }
  const indexPage = files.find((file) => file.rel === 'index.html');
  if (folders.has('index.html')) {
    problems.push('dossier: game/index.html is a directory, not the page');
  } else if (indexPage === undefined) {
    problems.push("dossier: game/index.html is missing (the page a browser opens, at game's root)");
  } else if (indexPage.bytes > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html is ${fmt(indexPage.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }
  return problems;
}

function screenshotProblems(stagedDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (value: number): string => value.toLocaleString('en-US');
  const shotsDir = join(stagedDir, 'screenshots');
  if (!isPlainDirectory(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds the PNG or JPEG screenshots, the first by name the cover)');
    return problems;
  }
  const countCap = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const sizeCap = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  const names = readListing(shotsDir, 'screenshots/', problems)
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
  if (names.length === 0) {
    problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  }
  if (names.length > countCap) {
    problems.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(countCap)}): ${names.join(', ')}`);
  }
  for (const name of names) {
    const shotPath = join(shotsDir, name);
    if (!SHOT_NAME_OK.test(name)) {
      problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const size = lstatSync(shotPath).size;
    if (size > sizeCap) {
      problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(sizeCap)})`);
    }
    const header = Buffer.alloc(8);
    const handle = openSync(shotPath, 'r');
    try {
      readSync(handle, header, 0, 8, 0);
    } finally {
      closeSync(handle);
    }
    const looksPng = header.equals(PNG_SIGNATURE);
    const looksJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    if (!looksPng && !looksJpeg) {
      problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
  return problems;
}

/** Everything wrong with the staged copy, then buildDossier's first refusal. */
function refusalReport(stagedDir: string, caps: DossierCaps, firstRefusal: Error): string {
  let problems: string[] = [];
  try {
    problems = [...gameTreeProblems(stagedDir, caps), ...screenshotProblems(stagedDir, caps)];
  } catch {
    // A file vanished mid-walk; buildDossier's own words below still stand.
  }
  if (problems.length === 0) {
    return `main.ts: no dossier.json written: ${firstRefusal.message}`;
  }
  const reasonWord = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${reasonWord}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${firstRefusal.message})`,
  ].join('\n');
}

handIn();
