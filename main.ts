// Moonwell Garden — hand-in program for the make.fun gardening contest.
// Plain Node 22, standard library only. The playable entry lives in game/
// as static files; this script mirrors game/ plus screenshots/ into the
// output folder and then asks the vendored helper to summarise everything
// into dossier.json for the judges.
//
// Local dry run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  cpSync,
  existsSync,
  mkdirSync,
  writeFileSync,
  closeSync,
  lstatSync,
  openSync,
  readdirSync,
  readSync,
} from 'node:fs';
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

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror the two payload folders first so the dossier describes exactly
// what was handed in, byte for byte.
mkdirSync(targetDir, { recursive: true });
cpSync(join(rootDir, 'game'), join(targetDir, 'game'), { recursive: true });
mkdirSync(join(targetDir, 'screenshots'), { recursive: true });
if (existsSync(join(rootDir, 'screenshots'))) {
  cpSync(join(rootDir, 'screenshots'), join(targetDir, 'screenshots'), { recursive: true });
}

// Limits mirrored from the scorer's gate: the dossier builder enforces
// them, and the report helper below re-checks them so a refusal lists
// every problem at once instead of only the first.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(targetDir, 'dossier.json'), buildDossier(targetDir, limits));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(describeRefusals(targetDir, 'game', limits, err));
  process.exitCode = 1;
}

// ---- refusal reporting (shared shape across make.fun kits) ----

function collectRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const capFor = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDir = (p: string): boolean => {
    try {
      return lstatSync(p).isDirectory();
    } catch {
      return false;
    }
  };
  const listDir = (p: string, shown: string) => {
    try {
      return readdirSync(p, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  const treeRoot = join(dir, root);
  const entryCap = capFor('max_files') ?? Infinity;
  const byteCap = capFor('max_bytes') ?? Infinity;
  const pathCap = capFor('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDir(treeRoot)) {
    problems.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const tooLong: string[] = [];
    const perTop = new Map<string, number>();
    let entryCount = 0;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      for (const e of listDir(rel === '' ? treeRoot : join(treeRoot, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > pathCap) tooLong.push(`dossier cap: ${root}/${path} is a path of ${fmt(pathBytes)} bytes (max ${fmt(pathCap)})`);
        entryCount++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeRoot, path));
        if (st.isDirectory()) {
          dirs.push(path);
          pending.push(path);
        } else if (st.isFile()) {
          files.push({ path, bytes: st.size });
        } else {
          problems.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        }
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    problems.push(...tooLong.slice(0, 5));
    if (tooLong.length > 5) problems.push(`dossier cap: ... and ${fmt(tooLong.length - 5)} more paths under ${root}/ over ${fmt(pathCap)} bytes`);
    if (entryCount > entryCap) {
      const most = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, c]) => `${root}/${t}/ (${fmt(c)})`);
      problems.push(`dossier cap: ${root}/ has ${fmt(entryCount)} files and directories (max ${fmt(entryCap)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const totalBytes = files.reduce((s, f) => s + f.bytes, 0);
    if (totalBytes > byteCap) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${fmt(f.bytes)} bytes)`);
      problems.push(`dossier cap: ${root}/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(byteCap)}); the largest: ${largest.join(', ')}`);
    }
    const indexFile = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) problems.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (indexFile === undefined) problems.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (indexFile.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: ${root}/index.html is ${fmt(indexFile.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const shotCap = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const shotByteCap = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const names = listDir(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (names.length > shotCap) problems.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(shotCap)}): ${names.join(', ')}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const p = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      const size = lstatSync(p).size;
      if (size > shotByteCap) problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(shotByteCap)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(p, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

function describeRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, root, caps);
  } catch {
    // If the re-check itself trips over a vanished file, the builder's
    // own message below is still the authoritative refusal.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
