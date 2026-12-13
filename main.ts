// main.ts — FLOODLINE hand-in: copies game/ and screenshots/ into the
// output directory and writes dossier.json with buildDossier from the
// kit vendor file. Node 22 runs this as-is; two runs are byte-identical.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
function copyTreeIntoOutput(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) copyTreeIntoOutput(from, to);
    else if (entry.isFile()) cpSync(from, to);
  }
}
function handInFloodline(): void {
  const gameDir = join(REPO_ROOT, "game");
  const shotsDir = join(REPO_ROOT, "screenshots");
  if (!existsSync(gameDir)) throw new Error("main.ts: no game/ directory");
  if (!existsSync(shotsDir)) throw new Error("main.ts: no screenshots/ directory");
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyTreeIntoOutput(gameDir, join(OUTPUT_DIR, "game"));
  copyTreeIntoOutput(shotsDir, join(OUTPUT_DIR, "screenshots"));
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, "dossier.json"), dossier);
  console.log("wrote dossier.json (" + dossier.length + " bytes)");
}
handInFloodline();
