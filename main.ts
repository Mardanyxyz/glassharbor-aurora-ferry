// GLASSHARBOR — The Aurora Ferry: entry program (Node 22, standard library only).
// Copies the static game and its screenshots to /output (MAKEFUN_OUTPUT_DIR outside
// the grader) and writes dossier.json with the kit's buildDossier, byte for byte
// what the scorer rebuilds. The game itself lives under game/ and plays offline.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function copyEntryTree(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, "game"), join(out, "game"), { recursive: true });
  mkdirSync(join(out, "screenshots"), { recursive: true });
  if (existsSync(join(here, "screenshots"))) {
    cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
  }
}

function writeDossier(): void {
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  try {
    writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
    console.log("glassharbor: game/, screenshots/ and dossier.json written to", out);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error("glassharbor: dossier refused:", err.message);
    process.exitCode = 1;
  }
}

copyEntryTree();
writeDossier();
