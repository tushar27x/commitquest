// Writes lib/hero-canvas/golden.json: a hash of the frame the Hero Roster v2 artifact draws for each
// class, level, mood and time. The parity test compares the web engine with these hashes.
//
// Not run in CI (the artifact is not in the repo). Usage:
//   node scripts/gen-hero-golden.mjs <path to the artifact .html>
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const file = process.argv[2];
if (!file) {
  console.error("usage: node scripts/gen-hero-golden.mjs <artifact.html>");
  process.exit(1);
}

const html = readFileSync(file, "utf8");
const start = html.indexOf("<script>") + "<script>".length;
const end = html.indexOf("// ===== page wiring =====");
const code = html.slice(start, end) + "\n;({ renderChar, CLASSES, getBuf: () => buf })";

class ImageData {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }
}
const api = vm.runInNewContext(code, { ImageData, Math, parseInt, console });
const ctx = { putImageData() {} };

function hash(buf) {
  let h = 0x811c9dc5;
  for (let i = 0; i < buf.length; i++) {
    h ^= buf[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const STAGES = [1, 2, 3, 4, 5, 7, 10, 12, 15, 20, 25, 30, 40, 50];
const MOODS = ["happy", "okay", "weak", "hungry", "sleeping", "pumped", "onfire", "nightowl", "welcome", "proud", "relaxed"];
const frames = [];
for (const def of api.CLASSES) {
  const cell = (level, mood, t) => {
    api.renderChar(def, t, mood, ctx, level);
    frames.push({ class: def.id, level, mood, t, hash: hash(api.getBuf()) });
  };
  for (const level of STAGES) for (const t of [0.37, 2.1]) cell(level, "happy", t);
  for (const level of [1, 15, 50]) for (const mood of MOODS) cell(level, mood, 1.3);
}

writeFileSync(new URL("../lib/hero-canvas/golden.json", import.meta.url), JSON.stringify(frames) + "\n");
console.log(`${frames.length} frames`);
