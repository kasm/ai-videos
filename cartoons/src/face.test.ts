import assert from "node:assert/strict";
import { test } from "node:test";
import { EMOTIONS, eyesSvg, faceOf, feelsAny, mouthSvg, type Face, type Feelings } from "./face.ts";
import { readLibrary } from "./library.ts";
import { characterSvg, type Actor } from "./picture.ts";

// Pip as the library draws him, and Bo, whose eyes are rects: no face can be drawn on them.
const library = readLibrary({
  file: "library",
  raw: {
    characters: {
      pip: {
        shoulder: [100, -203],
        parts: {
          body: [{ shape: "rect", at: [0, -170], size: [220, 340], round: 110, fill: "#f2a33a" }],
          arm: [{ shape: "rect", at: [100, -150], size: [44, 150], round: 22, fill: "#d9861f" }],
          eyes: [
            { shape: "ellipse", at: [-45, -250], size: [48, 60], fill: "#ffffff" },
            { shape: "ellipse", at: [45, -250], size: [48, 60], fill: "#ffffff" },
            { shape: "ellipse", at: [-30, -246], size: [20, 26], fill: "#2b2d42" },
            { shape: "ellipse", at: [60, -246], size: [20, 26], fill: "#2b2d42" },
          ],
          mouth: [{ shape: "ellipse", at: [0, -170], size: [70, 18], fill: "#5b2333" }],
        },
      },
      bo: {
        parts: {
          body: [{ shape: "rect", at: [0, -100], size: [100, 200], fill: "#f2a33a" }],
          eyes: [
            { shape: "rect", at: [-20, -160], size: [30, 30], fill: "#ffffff" },
            { shape: "rect", at: [20, -160], size: [30, 30], fill: "#ffffff" },
          ],
          mouth: [{ shape: "rect", at: [0, -100], size: [60, 12], fill: "#27324f" }],
        },
      },
    },
  },
});
const pip = library.characters.pip!;
const actor = (feels?: Feelings, eyes = 1): Actor => ({ name: "pip", at: [960, 880], facing: 1, arm: 0, eyes, ...(feels ? { feels } : {}) });
const drawn = (feels?: Feelings, { eyes = 1, mouth = 0 } = {}) => characterSvg(pip, actor(feels, eyes), mouth);

test("a character that feels nothing is drawn as the library draws it, blinking and talking too", () => {
  for (const state of [{}, { eyes: 0.4 }, { mouth: 0.6 }]) {
    const today = drawn(undefined, state);
    for (const none of [{}, { joy: 0 }, Object.fromEntries(EMOTIONS.map((emotion) => [emotion, 0]))]) {
      assert.equal(drawn(none, state), today, JSON.stringify(none));
    }
  }
  assert.equal(feelsAny({ joy: 0, anger: -1 }), false, "what is below 0 is none");
  assert.equal(feelsAny({ fear: 0.01 }), true);
});

test("each emotion moves the features it shows itself in", () => {
  const of = (emotion: keyof Feelings) => faceOf({ [emotion]: 1 });
  assert.ok(of("joy").mouthCurve > 0.5 && of("joy").lidBotL > 0.3, "joy: the corners up, the cheeks pushing the lower lids");
  assert.ok(of("sadness").mouthCurve < -0.5 && of("sadness").browTiltL > 0.5, "sadness: the corners down, the inner ends of the brows up");
  assert.ok(of("anger").browTiltL < -0.5 && of("anger").browYL < -0.5 && of("anger").lidTopL > 0, "anger: the brows down in a V, the lids narrowed");
  assert.ok(of("surprise").browYL > 0.5 && of("surprise").lidTopL < -0.5 && of("surprise").mouthOpen > 0.5, "surprise: the brows high, the eyes wide, the mouth open");
  assert.ok(of("fear").browYL > 0.5 && of("fear").browTiltL > 0.3 && of("fear").lidTopL < -0.5, "fear: the brows high, their inner ends up, the eyes wide");
  assert.ok(of("disgust").mouthSkew > 0.3 && of("disgust").mouthCurve < 0, "disgust: one side of the lip up");
  assert.ok(of("suspicion").browYR - of("suspicion").browYL > 1 && of("suspicion").lidTopL > 0.3, "suspicion: one brow up and one down, the lids narrowed");
  assert.ok(of("shyness").blush > 0.5 && of("shyness").gazeY > 0.5 && of("shyness").mouthCurve > 0, "shyness: a blush, the eyes down, a small smile");
});

test("a feature comes in over its own stretch of the strength: a faint smile is the mouth alone", () => {
  const faint = faceOf({ joy: 0.2 });
  assert.ok(faint.mouthCurve > 0.1, "the corners are up");
  assert.equal(faint.lidBotL, 0, "the cheeks are not");
  assert.equal(faint.mouthOpen, 0, "nor is the mouth open");
  const smiles = [0.2, 0.4, 0.6, 0.8, 1].map((joy) => faceOf({ joy }).mouthCurve);
  assert.deepEqual([...smiles].sort((a, b) => a - b), smiles, "a stronger joy is a wider smile");
});

test("two that pull against each other keep their own: sad brows over a smile, not a blank mean", () => {
  const both = faceOf({ joy: 1, sadness: 1 });
  const [joy, sadness] = [faceOf({ joy: 1 }), faceOf({ sadness: 1 })];
  assert.ok(Math.abs((joy.mouthCurve + sadness.mouthCurve) / 2) < 0.1, "their mean would be a flat mouth");
  assert.ok(both.mouthCurve > 0.2, "the mouth is joy's, held back");
  assert.ok(both.mouthCurve < joy.mouthCurve);
  assert.ok(both.browTiltL > 0.8 * sadness.browTiltL, "the brows are sadness's");
});

test("two that pull the same way do not pile up: fear with surprise stays a face", () => {
  const both = faceOf({ fear: 1, surprise: 1 });
  const [fear, surprise] = [faceOf({ fear: 1 }), faceOf({ surprise: 1 })];
  for (const feature of ["browYL", "lidTopL", "mouthOpen"] as const) {
    const sum = fear[feature] + surprise[feature];
    assert.ok(Math.abs(sum) > 1, `their sum would take ${feature} past its range`);
    assert.ok(Math.abs(both[feature]) <= Math.max(Math.abs(fear[feature]), Math.abs(surprise[feature])) + 1e-9, `${feature} is as far as the stronger one's at most`);
  }
});

test("every feature stays in its range, whatever the set", () => {
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const ranges: Record<string, [number, number]> = { lidBotL: [0, 1], lidBotR: [0, 1], mouthOpen: [0, 1], blush: [0, 1] };
  for (let tried = 0; tried < 2000; tried++) {
    const feels: Feelings = {};
    for (const emotion of EMOTIONS) if (random() < 0.4) feels[emotion] = random() * 1.4 - 0.2;
    for (const [feature, value] of Object.entries(faceOf(feels))) {
      const [low, high] = ranges[feature] ?? [-1, 1];
      assert.ok(value >= low && value <= high && Number.isFinite(value), `${feature} ${value} for ${JSON.stringify(feels)}`);
    }
  }
});

test("a brow shows only as the face moves it: a glad face keeps the character's look", () => {
  const brows = (feels: Feelings) => (drawn(feels).match(/stroke-linecap="round"/g) ?? []).length;
  assert.equal(brows({ joy: 1 }), 0, "joy moves no brow");
  assert.equal(brows({ shyness: 1 }), 0);
  assert.equal(brows({ sadness: 0.5 }), 2);
  assert.equal(brows({ joy: 0.6, suspicion: 0.8 }), 2);
  assert.match(drawn({ anger: 0.06 }),/stroke-linecap="round" opacity="0\.\d+"/, "a brow that has hardly moved is faint");
});

/** The numbers of a mouth's path, in order: x and y of each point. */
const numbers = (svg: string) => svg.match(/ d="([^"]*)"/)![1]!.match(/-?\d+(\.\d+)?/g)!.map(Number);

const rest = Object.fromEntries(Object.keys(faceOf({ joy: 1 })).map((feature) => [feature, 0])) as Face;

test("a mouth at rest is the library's ellipse, so a face that comes in from none moves from it", () => {
  const [x0, y0, ...rest1] = numbers(mouthSvg(pip.parts.mouth!, rest, 0, 0.9)!);
  const [upper, lower] = [rest1.slice(0, 6), rest1.slice(6, 12)];
  // The middle of a cubic: 1/8 of each end and 3/8 of each control point.
  const middle = (from: [number, number], [ax, ay, bx, by, cx, cy]: number[]) => [(from[0] + 3 * ax! + 3 * bx! + cx!) / 8, (from[1] + 3 * ay! + 3 * by! + cy!) / 8];
  assert.deepEqual([x0, y0], [-35, -170], "the left corner: the ellipse's end");
  assert.deepEqual([upper[4], upper[5]], [35, -170], "the right corner");
  assert.deepEqual(middle([x0!, y0!], upper), [0, -179], "the top of the ellipse");
  assert.deepEqual(middle([35, -170], lower), [0, -161], "its bottom");
  assert.equal(mouthSvg([{ shape: "rect", at: [0, -100], size: [60, 12], fill: "#27324f" }], rest, 0, 0.9), undefined, "a mouth that is no ellipse shows no feeling");
});

test("talking opens the mouth from where the face has it", () => {
  const tops = (feels: Feelings, voice: number) => {
    const ys = numbers(mouthSvg(pip.parts.mouth!, faceOf(feels), voice, 0.9)!).filter((_, i) => i % 2 === 1);
    return Math.max(...ys) - Math.min(...ys);
  };
  assert.ok(tops({ joy: 0.5 }, 0.6) > tops({ joy: 0.5 }, 0) + 20, "a smile talks");
  assert.ok(tops({ surprise: 1 }, 0) > 40, "surprise opens it with no voice");
});

test("a blink closes the eyes between their lids, and leaves the brows", () => {
  const svg = eyesSvg("pip", pip.parts.eyes!, pip.parts.body!, faceOf({ anger: 1 }), 0.4)!;
  assert.match(svg, /^<g transform="matrix\(1 0 0 0\.4 0 -150\)">.*<\/g><path [^>]*stroke-linecap="round"[^>]*\/><path [^>]*\/>$/, "the eyes squashed towards the part's middle, y -250; the brows after them");
  assert.match(svg, /^<g transform="matrix\(1 0 0 0\.4 0 -150\)"><ellipse [^>]*fill="#f2a33a"\/>/, "the lids, Pip's colour, squashed with them");
  assert.match(svg, /clip-path="url\(#pip-eye0-top\)"/, "the upper lid cuts the eye");
});

test("the lids are the face's colour, not a stripe's that crosses the eye; a brow on a face nearly as dark as the pupils is lighter", () => {
  // A badger as dark as a mole: a white stripe up through each eye, and pupils nearly as dark as the fur.
  const { brock } = readLibrary({
    file: "library",
    raw: {
      characters: {
        brock: {
          parts: {
            body: [
              { shape: "rect", at: [0, -160], size: [250, 320], round: 115, fill: "#2b2d38" },
              { shape: "rect", at: [-35, -245], size: [26, 110], round: 13, fill: "#f0f2f5" },
              { shape: "rect", at: [35, -245], size: [26, 110], round: 13, fill: "#f0f2f5" },
            ],
            eyes: [
              { shape: "ellipse", at: [-38, -235], size: [42, 48], fill: "#ffffff" },
              { shape: "ellipse", at: [38, -235], size: [42, 48], fill: "#ffffff" },
              { shape: "ellipse", at: [-26, -232], size: [18, 22], fill: "#14151a" },
              { shape: "ellipse", at: [50, -232], size: [18, 22], fill: "#14151a" },
            ],
          },
        },
      },
    },
  }).characters;
  const svg = eyesSvg("brock", brock!.parts.eyes!, brock!.parts.body!, faceOf({ anger: 1 }), 1)!;
  assert.match(svg, /^<g><ellipse [^>]*fill="#2b2d38"\/><ellipse [^>]*fill="#2b2d38"\/><\/g>/, "the lids are the fur's, under the eyes");
  assert.equal((svg.match(/stroke="#95969c" stroke-width="[\d.]+" stroke-linecap="round"/g) ?? []).length, 2, "the brows halfway from the fur to white");
  assert.equal((eyesSvg("pip", pip.parts.eyes!, pip.parts.body!, faceOf({ anger: 1 }), 1)!.match(/stroke="#2b2d42" stroke-width="[\d.]+" stroke-linecap="round"/g) ?? []).length, 2, "Pip's are the pupils' colour");
  assert.doesNotMatch(eyesSvg("brock", brock!.parts.eyes!, [], faceOf({ anger: 1 }), 1)!, /fill="#2b2d38"/, "with nothing behind the eyes, nothing colours the lids");
});

test("eyes that are no whites with pupils show no feeling, and are drawn as written", () => {
  const bo = library.characters.bo!;
  const plain = characterSvg(bo, { name: "bo", at: [0, 880], facing: 1, arm: 0, eyes: 1 }, 0);
  const feeling = characterSvg(bo, { name: "bo", at: [0, 880], facing: 1, arm: 0, eyes: 1, feels: { anger: 1 } }, 0);
  assert.equal(feeling, plain);
});
