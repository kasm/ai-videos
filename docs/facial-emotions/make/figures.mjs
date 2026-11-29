// Draws the figures of docs/facial-emotions.md, and its demo page, from the toy
// face (face-core.mjs), into the folder above this one.
//   node docs/facial-emotions/make/figures.mjs
//   node docs/facial-emotions/make/figures.mjs <a folder for a PNG of each figure, to look at>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { NEUTRAL, between, combine, drawFace } from "./face-core.mjs";

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const made = here("../");
const [, , pngs] = process.argv;
const Resvg = pngs ? (await import("@resvg/resvg-js")).Resvg : undefined;
if (pngs) mkdirSync(pngs, { recursive: true });

const CELL = 210;
const FACE = 150;
const PAD = 24;
const FONT = `font-family="Segoe UI, system-ui, -apple-system, sans-serif"`;

const text = (x, y, words, more = "") => `<text x="${x}" y="${y}" ${FONT} ${more}>${words.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;

// rows: [{ heading, faces: [{ face, caption: [first, second] }] }]
function figure(name, rows) {
  const columns = Math.max(...rows.map((row) => row.faces.length));
  const width = PAD * 2 + columns * CELL;
  const out = [];
  let y = PAD;
  for (const row of rows) {
    if (row.heading) {
      out.push(text(PAD + 8, y + 16, row.heading, `font-size="16" font-weight="600" fill="#2f2a24"`));
      y += 34;
    }
    row.faces.forEach(({ face, caption = [] }, i) => {
      const cx = PAD + i * CELL + CELL / 2;
      out.push(drawFace(face, { x: cx, y: y + FACE * 0.56 + 4, size: FACE }));
      caption.forEach((line, k) => {
        out.push(text(cx, y + FACE * 1.06 + 30 + k * 19, line, `font-size="${k ? 13 : 14.5}" text-anchor="middle" fill="${k ? "#7a7268" : "#2f2a24"}"${k ? "" : ` font-weight="600"`}`));
      });
    });
    y += FACE * 1.06 + 30 + 19 * 2 + 14;
  }
  const height = y + PAD - 14;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">` +
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="14" fill="#fbf8f2" stroke="#e3dccd"/>` + out.join("") + `</svg>\n`;
  writeFileSync(join(made, `${name}.svg`), svg);
  if (Resvg) writeFileSync(join(pngs, `${name}.png`), new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
  console.log(`${name}.svg: ${width} x ${Math.round(height)}`);
}

const one = (name, w, options) => combine({ [name]: w }, options);
const pct = (w) => `${Math.round(w * 100)} %`;

// 1. The poses.
figure("poses", [
  {
    heading: "Eight poses of one face: two brows, two lids to an eye, a gaze, a mouth, two cheeks",
    faces: [{ face: NEUTRAL, caption: ["neutral"] }, ...["joy", "sadness", "anger", "fear"].map((name) => ({ face: one(name, 1), caption: [name] }))],
  },
  { faces: ["surprise", "disgust", "suspicion", "shyness"].map((name) => ({ face: one(name, 1), caption: [name] })) },
]);

// 2. Intensity: a pose scaled, and features that come in by stages.
const levels = [0.2, 0.4, 0.6, 0.8, 1];
figure("intensity", [
  { heading: "Joy as one pose, scaled: every feature moves a fifth at a time", faces: levels.map((w) => ({ face: one("joy", w, { staged: false }), caption: [pct(w)] })) },
  {
    heading: "Joy in stages: the corners first, then the cheeks, then the open mouth",
    faces: levels.map((w, i) => ({ face: one("joy", w, { staged: true }), caption: [pct(w), ["pleased", "smiling", "glad", "happy", "laughing"][i]] })),
  },
]);

// 3. Opposite pulls cancel.
const sad = { joy: 1, sadness: 1 };
figure("cancel", [
  {
    heading: "Joy and sadness together: the mean cancels, the regions keep both",
    faces: [
      { face: one("joy", 1), caption: ["joy"] },
      { face: one("sadness", 1), caption: ["sadness"] },
      { face: combine(sad, { mode: "mix", staged: false }), caption: ["the mean of the two", "mouth flat, brows half: nobody's face"] },
      { face: combine(sad, { mode: "rules" }), caption: ["by region, with a corrective", "sad brows over a small smile"] },
    ],
  },
]);

// 4. Pulls the same way pile up.
const scare = { fear: 1, surprise: 1 };
figure("overdrive", [
  {
    heading: "Fear and surprise together: the sum goes off the model",
    faces: [
      { face: one("fear", 1), caption: ["fear"] },
      { face: one("surprise", 1), caption: ["surprise"] },
      { face: combine(scare, { mode: "sum", staged: false }), caption: ["the sum of the two", "eyes, brows and jaw at twice their reach"] },
      { face: combine(scare, { mode: "rules" }), caption: ["by region, bent into range", "startled: within the face"] },
    ],
  },
]);

// 5. Joy and suspicion.
const sly = { joy: 1, suspicion: 1 };
figure("joy-suspicion", [
  {
    heading: "Joy and suspicion",
    faces: [
      { face: one("joy", 1), caption: ["joy"] },
      { face: one("suspicion", 1), caption: ["suspicion"] },
      { face: combine(sly, { mode: "mix", staged: false }), caption: ["the mean of the two", "half a smile, half a squint"] },
      { face: combine(sly, { mode: "sum", staged: false }), caption: ["the sum of the two", "a laugh with shut eyes"] },
    ],
  },
  {
    faces: [
      { face: combine(sly, { mode: "rules", correctives: false }), caption: ["by region", "suspicion's eyes, joy's mouth"] },
      { face: combine(sly, { mode: "rules" }), caption: ["by region, with a corrective", "the laugh closes into a smirk: sly"] },
      { face: combine({ joy: 0.5, suspicion: 1 }, { mode: "rules" }), caption: ["joy 50 %, suspicion 100 %", "wary, a little amused"] },
      { face: combine({ joy: 1, suspicion: 0.4 }, { mode: "rules" }), caption: ["joy 100 %, suspicion 40 %", "glad, with a doubt"] },
    ],
  },
]);

// 6. Shyness: its order, and with joy.
const bashful = { joy: 1, shyness: 1 };
figure("shyness", [
  {
    heading: "Shyness in stages: the eyes down first, then the held smile, the blush last",
    faces: levels.map((w, i) => ({ face: one("shyness", w, { staged: true }), caption: [pct(w), ["a glance away", "eyes down", "a small smile", "the cheeks colour", "bashful"][i]] })),
  },
  {
    heading: "Joy and shyness",
    faces: [
      { face: one("joy", 1), caption: ["joy"] },
      { face: one("shyness", 1), caption: ["shyness"] },
      { face: combine(bashful, { mode: "mix", staged: false }), caption: ["the mean of the two", "half a laugh, half a blush"] },
      { face: combine(bashful, { mode: "rules", correctives: false }), caption: ["by region", "shy eyes over an open laugh"] },
      { face: combine(bashful, { mode: "rules" }), caption: ["by region, with a corrective", "the laugh held back: a bashful smile"] },
    ],
  },
]);

// 7. A change from one face to another.
const glad = one("joy", 1);
const cross = one("anger", 1);
const moments = [0, 0.25, 0.5, 0.75, 1];
figure("transition", [
  { heading: "From joy to anger, every feature at once: the middle is nobody's face", faces: moments.map((t) => ({ face: between(glad, cross, t, false), caption: [pct(t)] })) },
  {
    heading: "The same, the brows first and the mouth last: the eyes turn before the smile goes",
    faces: moments.map((t) => ({ face: between(glad, cross, t, true), caption: [pct(t)] })),
  },
]);

// The demo: the page's template with the face's code in it.
const core = readFileSync(here("./face-core.mjs"), "utf8").replace(/\r\n/g, "\n").replace(/^export \{[^}]*\};\n/m, "");
if (core.includes("export ")) throw new Error("the face's code still exports");
const template = readFileSync(here("./demo.template.html"), "utf8").replace(/\r\n/g, "\n");
writeFileSync(join(made, "demo.html"), template.replace("/*CORE*/", () => core.trim()));
console.log("demo.html");
