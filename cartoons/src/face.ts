// A face that feels several things at once: a set of emotions, each 0 to 1, made into one face, and the
// face drawn on a character from its eyes and its mouth as the library draws them (docs/facial-emotions.md
// has the research). A face is a few numbers, the features: each brow's height and slant, each eye's lids,
// the gaze, the mouth's curve, width, skew and opening, a blush. Each emotion moves some of them, each
// feature coming in over its own stretch of the emotion's strength. Where two emotions move one region of
// the face, the one that claims it more strongly has it, more as it grows: neither their mean, which
// cancels, nor their sum, which piles up. A pair that still looks wrong has a correction of its own. With
// no feeling nothing here is drawn, and the character is as the library draws it. Pure, as the picture is.
import type { Library } from "./library.ts";

type Shape = Library["characters"][string]["parts"][string][number];
type Ellipse = Extract<Shape, { shape: "ellipse" }>;

/** The emotions a face shows. */
export const EMOTIONS = ["joy", "sadness", "anger", "fear", "surprise", "disgust", "suspicion", "shyness"] as const;
export type Emotion = (typeof EMOTIONS)[number];

/** A set of emotions, each 0 to 1: one it leaves out is 0. */
export type Feelings = Partial<Record<Emotion, number>>;

/** The regions of a face: where one emotion's claim counts against another's. */
type Region = "brows" | "lids" | "gaze" | "mouth" | "cheeks";

/**
 * The features, each with its region and the range it stays in. L is the eye on the left as the character
 * is drawn, facing right (the one at the back), and R the one on the right (at the front).
 * - browY: raised (+) or lowered; browTilt: the inner end up (+, sad) or down (angry).
 * - lidTop: the upper lid comes down (+), or the eye opens wide (-); lidBot: the lower lid comes up.
 * - gazeX: the pupils go forward (+) or back; gazeY: down (+) or up.
 * - mouthCurve: the corners up (+) or down; mouthOpen; mouthWide: wider (+) or narrower; mouthSkew: the
 *   front corner higher (+).
 * - blush: a mark on each cheek.
 */
const FEATURES = {
  browYL: ["brows", -1, 1],
  browYR: ["brows", -1, 1],
  browTiltL: ["brows", -1, 1],
  browTiltR: ["brows", -1, 1],
  lidTopL: ["lids", -1, 1],
  lidTopR: ["lids", -1, 1],
  lidBotL: ["lids", 0, 1],
  lidBotR: ["lids", 0, 1],
  gazeX: ["gaze", -1, 1],
  gazeY: ["gaze", -1, 1],
  mouthCurve: ["mouth", -1, 1],
  mouthOpen: ["mouth", 0, 1],
  mouthWide: ["mouth", -1, 1],
  mouthSkew: ["mouth", -1, 1],
  blush: ["cheeks", 0, 1],
} as const satisfies Record<string, [Region, number, number]>;
type Feature = keyof typeof FEATURES;

/** A face: every feature's number. */
export type Face = Record<Feature, number>;

const both = <Name extends string>(name: Name, value: number) => ({ [`${name}L`]: value, [`${name}R`]: value }) as Record<`${Name}L` | `${Name}R`, number>;

/**
 * How each emotion looks: its `pose` at full strength; how strongly it `claims` each region against
 * another emotion that moves it too (left out: none, so it never pulls that region to rest); and the
 * stretch of its strength over which each feature comes in (`stages`, a pair's two sides alike; left out:
 * all of it, evenly). A faint smile is the mouth alone; the cheeks and the open mouth come with a strong one.
 */
const LOOKS: Record<Emotion, { pose: Partial<Face>; claims: Partial<Record<Region, number>>; stages: Partial<Record<string, [number, number]>> }> = {
  joy: {
    pose: { ...both("lidBot", 0.55), mouthCurve: 1, mouthOpen: 0.55, mouthWide: 0.3 },
    claims: { lids: 0.5, mouth: 1 },
    stages: { mouthCurve: [0, 0.55], mouthWide: [0.1, 0.7], lidBot: [0.35, 0.9], mouthOpen: [0.55, 1] },
  },
  sadness: {
    pose: { ...both("browTilt", 1), ...both("browY", -0.1), ...both("lidTop", 0.35), gazeY: 0.5, mouthCurve: -0.9, mouthWide: -0.2 },
    claims: { brows: 1, lids: 0.6, gaze: 0.5, mouth: 0.6 },
    stages: { browTilt: [0, 0.6], mouthCurve: [0.15, 0.8], lidTop: [0.3, 1], gazeY: [0.4, 1] },
  },
  anger: {
    pose: { ...both("browY", -0.85), ...both("browTilt", -1), ...both("lidTop", 0.3), ...both("lidBot", 0.3), mouthCurve: -0.7, mouthWide: 0.15 },
    claims: { brows: 1, lids: 0.7, gaze: 0.3, mouth: 0.7 },
    stages: { browTilt: [0, 0.5], browY: [0, 0.7], lidTop: [0.2, 0.8], lidBot: [0.3, 0.9], mouthCurve: [0.2, 0.8] },
  },
  fear: {
    pose: { ...both("browY", 0.8), ...both("browTilt", 0.6), ...both("lidTop", -0.9), mouthCurve: -0.45, mouthOpen: 0.45, mouthWide: 0.3 },
    claims: { brows: 0.8, lids: 1, gaze: 0.6, mouth: 0.6 },
    stages: { lidTop: [0, 0.6], browY: [0.1, 0.7], browTilt: [0.1, 0.7], mouthOpen: [0.5, 1], mouthWide: [0.3, 1] },
  },
  surprise: {
    pose: { ...both("browY", 1), ...both("lidTop", -1), mouthOpen: 0.9, mouthWide: -0.4 },
    claims: { brows: 0.9, lids: 1, gaze: 0.3, mouth: 0.8 },
    stages: { browY: [0, 0.6], lidTop: [0.1, 0.7], mouthOpen: [0.35, 1], mouthWide: [0.35, 1] },
  },
  disgust: {
    pose: { ...both("browY", -0.5), ...both("browTilt", -0.35), ...both("lidBot", 0.6), ...both("lidTop", 0.2), mouthCurve: -0.55, mouthSkew: 0.7, mouthWide: -0.1, mouthOpen: 0.15 },
    claims: { brows: 0.5, lids: 0.5, mouth: 0.9 },
    stages: { mouthSkew: [0, 0.6], lidBot: [0.2, 0.8], mouthCurve: [0.2, 0.9], mouthOpen: [0.7, 1] },
  },
  // One brow up and one down, the lids narrowed, the eyes to the side: a convention of emoji and animators,
  // no measured face.
  suspicion: {
    pose: { browYL: -0.75, browYR: 0.7, browTiltL: -0.5, lidTopL: 0.55, lidTopR: 0.3, ...both("lidBot", 0.5), gazeX: 0.9, mouthCurve: -0.1, mouthWide: -0.35, mouthSkew: 0.25 },
    claims: { brows: 0.9, lids: 1, gaze: 1, mouth: 0.3 },
    stages: { lidTop: [0, 0.6], lidBot: [0, 0.6], gazeX: [0.15, 0.7], browY: [0.3, 1], browTilt: [0.3, 1] },
  },
  // Embarrassment's display, less the head and the hand: the eyes down and back first, a small smile with
  // the lips pressed, the lids narrowed, and the blush last.
  shyness: {
    pose: { gazeY: 0.75, gazeX: -0.45, ...both("lidTop", 0.3), ...both("lidBot", 0.25), mouthCurve: 0.45, mouthWide: -0.4, blush: 1 },
    claims: { brows: 0.1, lids: 0.6, gaze: 1, mouth: 0.5, cheeks: 1 },
    stages: { gazeY: [0, 0.45], gazeX: [0.1, 0.55], lidTop: [0.1, 0.7], lidBot: [0.2, 0.8], mouthCurve: [0.2, 0.8], mouthWide: [0.2, 0.8], blush: [0.4, 1] },
  },
};

/** What two emotions together add that neither has alone, by the product of their strengths. */
const PAIRS: { of: [Emotion, Emotion]; pose: Partial<Face> }[] = [
  // Sly: the laugh closes into a smile on one side.
  { of: ["joy", "suspicion"], pose: { mouthOpen: -0.6, mouthSkew: 0.8, mouthWide: -0.15, browYR: 0.15 } },
  // Bittersweet: a smile held back under sad brows.
  { of: ["joy", "sadness"], pose: { mouthOpen: -0.6, mouthWide: -0.2, mouthCurve: -0.3, ...both("lidBot", -0.2) } },
  // Gloating.
  { of: ["joy", "anger"], pose: { mouthWide: 0.25, mouthOpen: 0.15, ...both("lidBot", 0.2) } },
  // Bashful: the smile held back.
  { of: ["joy", "shyness"], pose: { mouthOpen: -0.6, mouthWide: -0.35, mouthCurve: -0.2 } },
];

/** How much more clearly than a plain weighted mean the stronger claim wins a region. */
const SHARP = 3;

/** 0 to 1, slow at both ends. */
const eased = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** Past 0.8 of its range a number is bent towards the range's end, and never goes over it. */
function soft(value: number, low: number, high: number): number {
  const limit = value < 0 ? -low : high;
  if (limit === 0) return 0;
  const x = Math.abs(value) / limit;
  const y = x <= 0.8 ? x : 0.8 + 0.2 * Math.tanh((x - 0.8) / 0.2);
  return Math.sign(value) * y * limit;
}

/** A strength as a face takes it: 0 to 1. */
const strength = (weight: number | undefined) => Math.min(1, Math.max(0, weight ?? 0));

/** Whether a set has any feeling in it: one that has none draws the character as the library does. */
export const feelsAny = (feels: Feelings | undefined) => !!feels && EMOTIONS.some((emotion) => strength(feels[emotion]) > 0);

/** A set as a script's check gives it: the emotions it feels, in the list's order, each with its weight over 0. */
export const felt = (feels: Feelings): Feelings => Object.fromEntries(EMOTIONS.flatMap((emotion) => (strength(feels[emotion]) > 0 ? [[emotion, strength(feels[emotion])]] : [])));

/**
 * A set on its way from one to another, `p` of the way (0 to 1): each emotion's weight goes from the one
 * to the other, and the face is worked out from the weights as any mix's. So a smile grown slowly passes
 * through every strength of it, and its middle is a face (docs/facial-emotions.md, 9.6).
 */
export function feelsBetween(from: Feelings, to: Feelings, p: number): Feelings {
  const between: Feelings = {};
  for (const emotion of EMOTIONS) {
    const weight = strength(from[emotion]) * (1 - p) + strength(to[emotion]) * p;
    if (weight > 0) between[emotion] = weight;
  }
  return between;
}

/**
 * The face of a set of emotions. Each feature is shared out within its region by the emotions' claims
 * there, each its strength times its claim, cubed; then each pair's correction is added, and every
 * feature bent into its range.
 */
export function faceOf(feels: Feelings): Face {
  const moved = EMOTIONS.flatMap((emotion) => {
    const weight = strength(feels[emotion]);
    if (weight === 0) return [];
    const { pose, claims, stages } = LOOKS[emotion];
    const adds: Partial<Face> = {};
    for (const [feature, full] of Object.entries(pose) as [Feature, number][]) {
      const [from, to] = stages[feature] ?? stages[feature.replace(/[LR]$/, "")] ?? [0, 1];
      adds[feature] = full * eased((weight - from) / (to - from));
    }
    return [{ weight, adds, claims }];
  });
  const face = {} as Face;
  for (const [feature, [region]] of Object.entries(FEATURES) as [Feature, (typeof FEATURES)[Feature]][]) {
    const claims = moved.map(({ weight, claims }) => (weight * (claims[region] ?? 0)) ** SHARP);
    const all = claims.reduce((sum, claim) => sum + claim, 0);
    face[feature] = all > 0 ? moved.reduce((sum, { adds }, i) => sum + (claims[i]! / all) * (adds[feature] ?? 0), 0) : 0;
  }
  for (const { of: [a, b], pose } of PAIRS) {
    const weight = strength(feels[a]) * strength(feels[b]);
    if (weight > 0) for (const [feature, change] of Object.entries(pose) as [Feature, number][]) face[feature] += weight * change;
  }
  for (const [feature, [, low, high]] of Object.entries(FEATURES) as [Feature, (typeof FEATURES)[Feature]][]) face[feature] = soft(face[feature], low, high);
  return face;
}

/** Hundredths of a pixel: the same text for the same face. */
const n = (value: number) => String(Math.round(value * 100) / 100 + 0);

const ellipseSvg = ({ at: [x, y], size: [w, h], fill }: Ellipse, extra = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w / 2)}" ry="${n(h / 2)}" fill="${fill}"${extra}/>`;

/** One eye of the library's `eyes`: its white, and the pupils drawn in it. */
interface Eye {
  white: Ellipse;
  pupils: Ellipse[];
}

/** Whether a point is inside a shape as SVG draws it: a rect's corners rounded by `round`, at most half of each side. */
function inside([x, y]: [number, number], shape: Shape): boolean {
  const [[cx, cy], [w, h]] = [shape.at, shape.size];
  if (shape.shape === "ellipse") return ((x - cx) / (w / 2)) ** 2 + ((y - cy) / (h / 2)) ** 2 < 1;
  const [dx, dy] = [Math.abs(x - cx), Math.abs(y - cy)];
  if (dx > w / 2 || dy > h / 2) return false;
  const [rx, ry] = [Math.min(shape.round ?? 0, w / 2), Math.min(shape.round ?? 0, h / 2)];
  const [ex, ey] = [dx - (w / 2 - rx), dy - (h / 2 - ry)];
  return ex <= 0 || ey <= 0 || (ex / rx) ** 2 + (ey / ry) ** 2 < 1;
}

/**
 * The colour of the face around an eye: the last shape drawn before the eyes that covers all of its white
 * (a body, a face on it), not a stripe or a patch that only crosses it. Nothing, when none does.
 */
function skinOf({ at: [cx, cy], size: [w, h] }: Ellipse, behind: Shape[]): string | undefined {
  const rim = Array.from({ length: 16 }, (_, k): [number, number] => [cx + (w / 2) * Math.cos((k * Math.PI) / 8), cy + (h / 2) * Math.sin((k * Math.PI) / 8)]);
  return behind.findLast((shape) => rim.every((point) => inside(point, shape)))?.fill;
}

/** A colour's relative luminance, 0 for black to 1 for white (WCAG's). */
function luminance(colour: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** How far apart two colours' lightness is: 1 for the same, 21 for black on white (WCAG's contrast ratio). */
const contrast = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

/** Halfway from a colour to white, or to black, whichever is further from it. */
function away(colour: string): string {
  const end = contrast(colour, "#ffffff") > contrast(colour, "#000000") ? 255 : 0;
  return `#${[1, 3, 5].map((i) => Math.round((parseInt(colour.slice(i, i + 2), 16) + end) / 2).toString(16).padStart(2, "0")).join("")}`;
}

/** The least contrast a brow in the pupils' colour has with the face it is drawn on: less, and it is drawn lighter (or darker). */
const BROW_CONTRAST = 1.5;

/**
 * A character's eyes, as its `eyes` part draws them: each shape whose middle is inside an earlier, larger
 * one is a pupil of that one, and every other is a white. Nothing, when a shape is no ellipse: such eyes
 * show no feeling.
 */
function eyesOf(shapes: Shape[]): Eye[] | undefined {
  const eyes: Eye[] = [];
  for (const shape of shapes) {
    if (shape.shape !== "ellipse") return undefined;
    const white = eyes.findLast(({ white }) => inside(shape.at, white) && shape.size[0] * shape.size[1] < white.size[0] * white.size[1]);
    if (white) white.pupils.push(shape);
    else eyes.push({ white: shape, pupils: [] });
  }
  return eyes;
}

/** A pupil moved by the gaze, `dx` and `dy` px, and kept in its white: never further out than it is drawn, or than its own size leaves room for. */
function looking(pupil: Ellipse, white: Ellipse, [rx, ry]: [number, number], dx: number, dy: number): Ellipse {
  const room = [rx - pupil.size[0] / 2, ry - pupil.size[1] / 2];
  const far = (x: number, y: number) => Math.hypot(x / room[0]!, y / room[1]!);
  const [x0, y0] = [pupil.at[0] - white.at[0], pupil.at[1] - white.at[1]];
  let [x, y] = [x0 + dx, y0 + dy];
  const most = Math.max(1, far(x0, y0));
  const now = far(x, y);
  if (now > most) [x, y] = [(x * most) / now, (y * most) / now];
  return { ...pupil, at: [white.at[0] + x, white.at[1] + y] };
}

/** How far a brow has moved (of its range, 1) when it shows whole: less, and it is fainter. */
const BROW_IN = 0.08;

/** The blush's colour, and how strong it is at most. */
const BLUSH = { fill: "#ff4f6d", opacity: 0.45 };

/**
 * The `eyes` part of a character that feels: under each eye a blush, each eye between its lids and looking
 * where the face says, squashed towards the part's middle line by a blink (`open`, 1 with none), and a brow
 * above each, which shows only as far as the face moves it. The lids are the face's colour, and so is what
 * a brow stands out from: the shapes `behind` the eyes tell it (see `skinOf`). `id` is the character's, for
 * the clips. Nothing, when the part has no eyes the face can be drawn on.
 */
export function eyesSvg(id: string, shapes: Shape[], behind: Shape[], face: Face, open: number): string | undefined {
  const eyes = eyesOf(shapes);
  if (!eyes || eyes.length === 0) return undefined;
  const middle = eyes.reduce((sum, { white }) => sum + white.at[0], 0) / eyes.length;
  const top = Math.min(...shapes.map(({ at, size }) => at[1] - size[1] / 2));
  const bottom = Math.max(...shapes.map(({ at, size }) => at[1] + size[1] / 2));
  const blinkAt = (top + bottom) / 2;
  const lidSkins: string[] = [];
  const blushes: string[] = [];
  const drawn: string[] = [];
  const brows: string[] = [];
  eyes.forEach(({ white, pupils }, i) => {
    const side = white.at[0] < middle ? "L" : "R";
    const inner = white.at[0] < middle ? 1 : -1;
    const [cx, cy] = white.at;
    const [w, h] = white.size;
    const dark = pupils[0]?.fill ?? "#2b2d42";
    const skin = skinOf(white, behind);
    const lidTop = face[`lidTop${side}`];
    const wide = Math.max(0, -lidTop);
    const shut = Math.max(0, lidTop);
    const [rx, ry] = [(w / 2) * (1 + 0.15 * wide), (h / 2) * (1 + 0.2 * wide)];
    const tilt = face[`browTilt${side}`];
    const name = `${id}-eye${i}`;
    if (face.blush > 0.01) {
      blushes.push(ellipseSvg({ shape: "ellipse", at: [cx - inner * 0.2 * w, cy + h / 2 + 0.18 * h], size: [0.95 * w, 0.38 * h], fill: BLUSH.fill }, ` opacity="${n(BLUSH.opacity * face.blush)}"`));
    }
    const eye = [ellipseSvg({ ...white, size: [2 * rx, 2 * ry] }), ...pupils.map((pupil) => ellipseSvg(looking(pupil, white, [rx, ry], face.gazeX * 0.5 * rx, face.gazeY * 0.4 * ry)))].join("");
    const defs: string[] = [];
    const clip = (part: string, svg: string) => {
      defs.push(`<clipPath id="${name}-${part}">${svg}</clipPath>`);
      return `url(#${name}-${part})`;
    };
    // What the white and its pupils are drawn within (the lids), and each lid's edge.
    const lids: string[] = [];
    const lines: string[] = [];
    const stroke = ` fill="none" stroke="${dark}" stroke-width="${n(0.07 * w)}"`;
    if (shut > 0.01) {
      // The upper lid's edge, its inner end higher on a sad face and lower on an angry one.
      const edge = cy - ry + shut * 2 * ry * 0.92;
      const slope = (-tilt * 0.2 * ry * inner) / rx;
      const y = (x: number) => edge + slope * (x - cx);
      const [x0, x1] = [cx - 2 * rx, cx + 2 * rx];
      lids.push(clip("top", `<polygon points="${n(x0)},${n(y(x0))} ${n(x1)},${n(y(x1))} ${n(x1)},${n(cy + 2 * ry)} ${n(x0)},${n(cy + 2 * ry)}"/>`));
      lines.push(`<line x1="${n(x0)}" y1="${n(y(x0))}" x2="${n(x1)}" y2="${n(y(x1))}"${stroke}/>`);
    }
    const lower = face[`lidBot${side}`];
    if (lower > 0.01) {
      // The lower lid, a cheek pushed up: the eye ends above a circle wider than it.
      const r = 2 * rx;
      const below = cy + ry + r - lower * ry * 0.95;
      const [x0, y0, x1, y1] = [cx - 2 * rx, cy - 2 * ry, cx + 2 * rx, cy + 2 * ry];
      const circle = `M${n(cx - r)} ${n(below)}A${n(r)} ${n(r)} 0 1 0 ${n(cx + r)} ${n(below)}A${n(r)} ${n(r)} 0 1 0 ${n(cx - r)} ${n(below)}Z`;
      // The part of the eye's box outside the circle: points in both are counted twice, and left out.
      lids.push(clip("bottom", `<path clip-rule="evenodd" d="M${n(x0)} ${n(y0)}H${n(x1)}V${n(y1)}H${n(x0)}Z${circle}"/>`));
      lines.push(`<circle cx="${n(cx)}" cy="${n(below)}" r="${n(r)}"${stroke}/>`);
    }
    // The lids are the face's colour where they cut the eye, so a stripe that crosses the eye does not show
    // through: under the blush, which is on them as on the cheek. Over them the white and its pupils within
    // both lids, and each lid's edge within the white.
    if (lids.length > 0 && skin) lidSkins.push(ellipseSvg({ ...white, size: [2 * rx, 2 * ry], fill: skin }));
    const lidded = lids.reduce((svg, within) => `<g clip-path="${within}">${svg}</g>`, eye);
    const edged = lines.length > 0 ? `<g clip-path="${clip("white", `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"/>`)}">${lines.join("")}</g>` : "";
    drawn.push(defs.join("") + lidded + edged);
    // The brow, above the eye: a brow at rest would change how the character looks with no feeling, so it
    // shows only as the face moves it, fading in over the first BROW_IN of the way.
    const browY = face[`browY${side}`];
    const shows = eased(Math.max(Math.abs(browY), Math.abs(tilt)) / BROW_IN);
    if (shows > 0.01) {
      const y = cy - h / 2 - 0.2 * h - browY * 0.22 * h - wide * 0.08 * h;
      const [innerX, outerX] = [cx + inner * 0.55 * w, cx - inner * 0.55 * w];
      const [innerY, outerY] = [y - tilt * 0.22 * h, y + tilt * 0.08 * h];
      const arch = 0.2 * w + Math.max(0, browY) * 0.1 * w;
      // In the pupils' colour, unless the face is nearly as dark (a black mole): then lighter than the face.
      const colour = skin && contrast(dark, skin) < BROW_CONTRAST ? away(skin) : dark;
      brows.push(`<path d="M${n(outerX)} ${n(outerY)}Q${n(cx)} ${n((innerY + outerY) / 2 - arch)} ${n(innerX)} ${n(innerY)}" fill="none" stroke="${colour}" stroke-width="${n(0.16 * w)}" stroke-linecap="round"${shows < 1 ? ` opacity="${n(shows)}"` : ""}/>`);
    }
  });
  const blink = open < 1 ? ` transform="matrix(1 0 0 ${n(open)} 0 ${n(blinkAt * (1 - open))})"` : "";
  const skins = lidSkins.length > 0 ? `<g${blink}>${lidSkins.join("")}</g>` : "";
  return `${skins}${blushes.join("")}<g${blink}>${drawn.join("")}</g>${brows.join("")}`;
}

/**
 * The `mouth` part of a character that feels, as a curve: its corners up in a smile and down in a frown,
 * wider or narrower, one corner higher, and open as the face says, and wider still as the voice opens it
 * (`voice`, 0 to 1), up to `tallest` of its width. Closed and at rest it is the library's flat ellipse, so a
 * face that comes in from none moves from it. Nothing, when the part is no single ellipse.
 */
export function mouthSvg(shapes: Shape[], face: Face, voice: number, tallest: number): string | undefined {
  const [mouth] = shapes;
  if (shapes.length !== 1 || mouth?.shape !== "ellipse") return undefined;
  const [cx, cy] = mouth.at;
  const [w, h] = mouth.size;
  const curve = face.mouthCurve;
  // A curved mouth, closed, is thinner than a flat one: a smile or a frown is a line, not a hole.
  const thick = h * (1 - 0.45 * Math.abs(curve));
  const open = face.mouthOpen + (1 - face.mouthOpen) * voice;
  const tall = thick + Math.max(0, tallest * w - thick) * open;
  const top = cy - thick / 2;
  const half = (w / 2) * (1 + 0.3 * face.mouthWide);
  const lift = 0.22 * w * curve;
  const dip = 0.16 * w * curve;
  const skew = 0.14 * w * face.mouthSkew;
  const corner = top + tall / 2 - lift;
  const [left, right] = [corner + skew, corner - skew];
  const [upper, lowest] = [top + dip, top + tall + dip];
  // Each lip a cubic from one corner to the other, through `y` at the middle: upright at both corners, as
  // half an ellipse is when they are level, and leaning in as the mouth curves, so its corners are points.
  // Its control points are 4/3 as far from the corners as the middle is.
  const [l, r] = [n(cx - half), n(cx + half)];
  const lean = half * (1 - 0.5 * Math.abs(curve));
  const [cl, cr] = [n(cx - lean), n(cx + lean)];
  const by = (y: number) => (4 / 3) * (y - (left + right) / 2);
  const [up, down] = [by(upper), by(lowest)];
  return `<path d="M${l} ${n(left)}C${cl} ${n(left + up)} ${cr} ${n(right + up)} ${r} ${n(right)}C${cr} ${n(right + down)} ${cl} ${n(left + down)} ${l} ${n(left)}Z" fill="${mouth.fill}"/>`;
}
