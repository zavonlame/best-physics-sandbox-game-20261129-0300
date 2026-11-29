// TUMBLEWORKS — the hand-in program for make.fun's "Make the best
// physics sandbox game" (best-physics-sandbox-game-20261129-0300).
//
// This file does one thing: hand the finished game to the grader. It
// copies the two folders the entry is made of — game/ (the game) and
// screenshots/ (the four pre-rendered captures) — into the output
// directory, then writes dossier.json with the kit's own buildDossier
// helper. No browser is started, nothing is downloaded, nothing is
// generated at hand-in time. The grader's machine has no Chrome, so the
// screenshots were rendered on the builder's machine and committed as
// files before this program ever runs.
//
// Run it by hand with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// On the grader MAKEFUN_OUTPUT_DIR is already set, and the whole
// hand-in has a 10-second wall budget — copying two folders and one
// dossier file takes well under a second.

import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The entry, in the program's own words:
// TUMBLEWORKS — a 2D physics sandbox where you build bridges, towers
// and vehicles from wood beams, steel beams, ropes, wheels, motor
// wheels, balloons and wrecking balls, then test them: a cart drives
// across your bridge, a tower must stand, and anything can snap.
// Four challenges (First Span, Heavy Haul, High Tower, Free Play), a
// budget for every part, beams that glow red as they strain and break
// with a snap, and four staged screenshots of the game itself.
// The physics is a small verlet engine written for this game — no
// library, no network, just static files the browser loads offline.
const BLURB = `TUMBLEWORKS — a 2D physics sandbox where you build bridges, towers and vehicles from wood beams, steel beams, ropes, wheels, motor wheels, balloons and wrecking balls, then test them: a cart drives across your bridge, a tower must stand, and anything can snap. Four challenges (First Span, Heavy Haul, High Tower, Free Play), a budget for every part, beams that glow red as they strain and break with a snap, and four staged screenshots of the game itself.`;

// The limits the kit's buildDossier enforces on the hand-in: how big
// the game tree may be, how long the dossier text may run, and how many
// screenshots of what size. The program passes them through instead of
// guessing — anything past a limit is refused by the helper.
const CAPS = {
  textMaxBytes: 163840,
  shotMax: 4,
  shotMaxBytes: 262144,
  gameMaxFiles: 993,
  gameMaxBytes: 50331648,
  gamePathMaxBytes: 1000,
};

// Every path is built from this file's own folder, never from the
// working directory — the grader may start the program from anywhere.
const rootDir = dirname(fileURLToPath(import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy a folder tree entry by entry, making directories as they are
// needed. A missing source folder is not an error — it just copies
// nothing — so the program stays safe if a folder is ever absent.
function copyTree(source, destination) {
  let copied = 0;
  let entries;
  try {
    entries = readdirSync(source, { withFileTypes: true });
  } catch {
    return copied;
  }
  mkdirSync(destination, { recursive: true });
  for (const entry of entries) {
    const from = join(source, entry.name);
    const to = join(destination, entry.name);
    if (entry.isDirectory()) {
      copied += copyTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
      copied += 1;
    }
  }
  return copied;
}

function handIn() {
  mkdirSync(targetDir, { recursive: true });
  const files = copyTree(join(rootDir, 'game'), join(targetDir, 'game'))
    + copyTree(join(rootDir, 'screenshots'), join(targetDir, 'screenshots'));
  const dossier = buildDossier(targetDir, {
    text_max_bytes: CAPS.textMaxBytes,
    screenshots: { max: CAPS.shotMax, max_bytes: CAPS.shotMaxBytes },
    game_max_files: CAPS.gameMaxFiles,
    game_max_bytes: CAPS.gameMaxBytes,
    game_path_max_bytes: CAPS.gamePathMaxBytes,
  });
  const dossierPath = join(targetDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  return { files, dossierBytes: statSync(dossierPath).size };
}

const result = handIn();
console.log(BLURB);
console.log(
  `Handed in ${result.files} files and dossier.json (${result.dossierBytes.toLocaleString('en-US')} bytes).`,
);
