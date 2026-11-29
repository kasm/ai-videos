// npm run faces [-- <character> ...]: a sheet of faces, out/faces.html, to judge them by eye. First every
// character side by side, each emotion at 1 and joy 0.6 with suspicion 0.8; then each character (every one
// in the library when none is named) with each emotion at 0.5 and at 1, joy in five steps, and sets of two;
// each face still, blinking and talking; and every emotion at 1 on the whole character, as big as a frame
// of a video shows it. Drawn by the plugin's own code from library.yaml. Not part of the plugin: it reads
// and writes files, which the plugin never does.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { EMOTIONS, type Feelings } from "./face.ts";
import { readLibrary, type Library } from "./library.ts";
import { characterSvg } from "./picture.ts";

const here = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** The library as the plugin gets it: without what is the video tool's (the voices, the volumes, the sounds). */
function library(): Library {
  const { sounds: _, ...raw } = parse(readFileSync(here("library.yaml"), "utf8")) as Record<string, unknown>;
  const characters = Object.fromEntries(Object.entries((raw.characters ?? {}) as Record<string, Record<string, unknown>>).map(([name, { voice: _v, volume: _l, ...rest }]) => [name, rest]));
  return readLibrary({ file: "library.yaml", raw: { ...raw, characters } });
}

type Character = Library["characters"][string];

/** How each face is shown: still, half-way through a blink, and talking (its mouth as a voice opens it half-way and more). */
const STATES = [
  { name: "still", eyes: 1, mouth: 0 },
  { name: "blinking", eyes: 0.4, mouth: 0 },
  { name: "talking", eyes: 1, mouth: 0.6 },
];

/** The faces, in rows: a heading and its sets. */
const ROWS: { heading: string; sets: Feelings[] }[] = [
  { heading: "No feeling: as the library draws it", sets: [{}] },
  { heading: "Each emotion at 0.5", sets: EMOTIONS.map((emotion) => ({ [emotion]: 0.5 })) },
  { heading: "Each emotion at 1", sets: EMOTIONS.map((emotion) => ({ [emotion]: 1 })) },
  { heading: "Joy in five steps", sets: [0.2, 0.4, 0.6, 0.8, 1].map((joy) => ({ joy })) },
  {
    heading: "Two at once",
    sets: [{ joy: 0.6, suspicion: 0.8 }, { joy: 0.5, sadness: 0.5 }, { joy: 1, sadness: 1 }, { fear: 0.5, surprise: 0.5 }, { fear: 1, surprise: 1 }],
  },
];

/** Every character side by side: no feeling, each emotion at 1, and a set of two. */
const OVERVIEW: Feelings[] = [{}, ...EMOTIONS.map((emotion) => ({ [emotion]: 1 })), { joy: 0.6, suspicion: 0.8 }];

const label = (feels: Feelings) => Object.entries(feels).map(([emotion, weight]) => `${emotion} ${weight}`).join(", ") || "none";

/** The box around a character's face, px from the point between its feet: its eyes and its mouth, with room for brows raised and a mouth open wide. */
function faceBox(character: Character): [number, number, number, number] {
  const shapes = [...(character.parts.eyes ?? []), ...(character.parts.mouth ?? [])];
  const eye = character.parts.eyes?.[0]?.size ?? [40, 50];
  const mouth = character.parts.mouth?.[0]?.size ?? [50, 14];
  const x0 = Math.min(...shapes.map(({ at, size }) => at[0] - size[0] / 2)) - 0.7 * eye[0];
  const x1 = Math.max(...shapes.map(({ at, size }) => at[0] + size[0] / 2)) + 0.7 * eye[0];
  const y0 = Math.min(...shapes.map(({ at, size }) => at[1] - size[1] / 2)) - 1.1 * eye[1];
  const y1 = Math.max(...shapes.map(({ at, size }) => at[1] + size[1] / 2)) + 1.1 * mouth[0];
  return [x0, y0, x1 - x0, y1 - y0];
}

/** A picture as an image of its own, so that the clips' names of one never meet another's. */
const image = (svg: string, title: string, height: number) => `<img src="data:image/svg+xml,${encodeURIComponent(svg)}" height="${height}" alt="${title}" title="${title}">`;

function face(name: string, character: Character, feels: Feelings, state: (typeof STATES)[number]): string {
  const [x, y, w, h] = faceBox(character);
  const drawn = characterSvg(character, { name, at: [0, 0], facing: 1, arm: 0, eyes: state.eyes, feels }, state.mouth);
  return image(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bfe3ff"/>${drawn}</svg>`, `${name}, ${label(feels)}, ${state.name}`, 150);
}

/** The whole character, as big as a 1920 by 1080 frame shows it on a page 960 px wide. */
function whole(name: string, character: Character, feels: Feelings): string {
  const edges = Object.values(character.parts).flat();
  const x0 = Math.min(...edges.map(({ at, size }) => at[0] - size[0] / 2)) - 20;
  const x1 = Math.max(...edges.map(({ at, size }) => at[0] + size[0] / 2)) + 20;
  const y0 = Math.min(...edges.map(({ at, size }) => at[1] - size[1] / 2)) - 40;
  const [w, h] = [x1 - x0, 20 - y0];
  const drawn = characterSvg(character, { name, at: [0, 0], facing: 1, arm: 0, eyes: 1, feels }, 0);
  return image(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${w}" height="${h}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#bfe3ff"/><rect x="${x0}" y="0" width="${w}" height="20" fill="#7cc36a"/>${drawn}</svg>`, `${name}, ${label(feels)}`, h / 2);
}

function sheet(characters: [string, Character][]): string {
  const heads = OVERVIEW.map((feels) => `<th>${label(feels)}</th>`).join("");
  const lines = characters.map(([name, character]) => `<tr><th><a href="#${name}">${name}</a></th>${OVERVIEW.map((feels) => `<td>${face(name, character, feels, STATES[0]!)}</td>`).join("")}</tr>`);
  const overview = `<h2>Every character</h2><table><tr><th></th>${heads}</tr>${lines.join("")}</table>`;
  const sections = characters.map(([name, character]) => {
    const rows = ROWS.map(({ heading, sets }) => {
      const cells = sets.map((feels) => `<figure>${STATES.map((state) => face(name, character, feels, state)).join("")}<figcaption>${label(feels)}</figcaption></figure>`);
      return `<h3>${heading}</h3><div class="row">${cells.join("")}</div>`;
    });
    const sizes = [{}, ...EMOTIONS.map((emotion) => ({ [emotion]: 1 })), { joy: 0.6, suspicion: 0.8 }].map((feels) => `<figure>${whole(name, character, feels)}<figcaption>${label(feels)}</figcaption></figure>`);
    return `<section id="${name}"><h2>${name}</h2>${rows.join("")}<h3>As big as a video shows it</h3><div class="row">${sizes.join("")}</div></section>`;
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Faces</title>
<style>
  body { font: 15px/1.4 system-ui, sans-serif; margin: 24px; color: #222; background: #fafafa; }
  h2 { margin: 40px 0 0; font-size: 26px; }
  h3 { margin: 20px 0 8px; font-size: 16px; color: #555; }
  .row { display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-end; }
  figure { margin: 0; padding: 6px; background: #fff; border: 1px solid #ddd; border-radius: 6px; }
  figure img { display: inline-block; margin-right: 3px; }
  figcaption { font-size: 13px; text-align: center; color: #333; }
  table { border-collapse: collapse; }
  th { font-size: 13px; font-weight: 600; color: #333; padding: 4px 6px; text-align: center; }
  tr > th:first-child { text-align: right; font-size: 15px; }
  td { padding: 3px; vertical-align: bottom; text-align: center; }
</style>
</head>
<body>
<h1>Faces</h1>
<p>Drawn by the cartoon plugin from <code>library.yaml</code>: <code>npm run faces</code> in <code>cartoons/</code>. First every character side by side, then each on its own, each face three times: still, half-way through a blink, and talking.</p>
${overview}
${sections.join("\n")}
</body>
</html>
`;
}

const { characters } = library();
const names = process.argv.slice(2);
const chosen = names.length > 0 ? names : Object.keys(characters);
for (const name of chosen) if (!characters[name]) throw new Error(`library.yaml has no character "${name}"`);
mkdirSync(here("out"), { recursive: true });
writeFileSync(here("out/faces.html"), sheet(chosen.map((name) => [name, characters[name]!])));
console.log(`out/faces.html: ${chosen.join(", ")}`);
