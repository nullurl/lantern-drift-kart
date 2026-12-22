// Lantern Drift Kart — hand-in program.
// Copies the static game and its screenshots to the output directory and
// writes dossier.json with the kit's buildDossier library, unchanged.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(from: string, to: string): number {
  let files = 0;
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from).sort();
  for (const name of names) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) {
      files += copyTree(src, dst);
    } else {
      cpSync(src, dst);
      files += 1;
    }
  }
  return files;
}

function main(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('game/index.html is missing');
  }
  if (!existsSync(shotsDir)) {
    throw new Error('screenshots/ is missing');
  }
  // Build the dossier first: if the caps reject the entry, fail before
  // touching the output directory at all.
  const dossier = buildDossier(repoRoot, CAPS);

  mkdirSync(outputDir, { recursive: true });
  for (const stale of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(outputDir, stale), { recursive: true, force: true });
  }
  const gameFiles = copyTree(gameDir, join(outputDir, 'game'));
  const shotFiles = copyTree(shotsDir, join(outputDir, 'screenshots'));
  if (shotFiles < 3 || shotFiles > 4) {
    throw new Error(`screenshots/ must hold 3 or 4 images, found ${shotFiles}`);
  }
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`lantern-drift-kart: ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.byteLength} bytes -> ${outputDir}`);
}

main();
