// A toy parametric cartoon face: the model behind the figures and the demo of
// docs/facial-emotions.md. Its numbers are illustrations: they are not measured,
// and they are not the app's design.

// What the face can do, each a number: its region, and the range it stays in.
const PARAMS = {
  browYL: ["brows", -1, 1], // + raised
  browYR: ["brows", -1, 1],
  browTiltL: ["brows", -1, 1], // + inner end up (sad), - inner end down (angry)
  browTiltR: ["brows", -1, 1],
  lidTopL: ["lids", -1, 1], // + the upper lid closes, - the eye widens
  lidTopR: ["lids", -1, 1],
  lidBotL: ["lids", 0, 1], // + the lower lid (the cheek) rises
  lidBotR: ["lids", 0, 1],
  gazeX: ["gaze", -1, 1], // + to the viewer's right
  gazeY: ["gaze", -1, 1], // + down
  pupil: ["gaze", -1, 1], // + larger
  mouthCurve: ["mouth", -1, 1], // + corners up
  mouthOpen: ["mouth", 0, 1],
  mouthWide: ["mouth", -1, 1],
  mouthSkew: ["mouth", -1, 1], // + the right corner higher
  blush: ["cheeks", 0, 1], // a mark on each cheek
};

const both = (name, value) => ({ [name + "L"]: value, [name + "R"]: value });

// Each emotion: its pose at full intensity; how strongly it claims each region
// when another emotion wants the same one (0: no opinion, 1: its signature);
// and the stretch of intensity over which each feature comes in.
const EMOTIONS = {
  joy: {
    pose: { ...both("browY", 0.35), ...both("lidBot", 0.55), mouthCurve: 1, mouthOpen: 0.55, mouthWide: 0.3 },
    owns: { brows: 0.2, lids: 0.5, gaze: 0, mouth: 1 },
    stages: { mouthCurve: [0, 0.55], mouthWide: [0.1, 0.7], lidBot: [0.35, 0.9], browY: [0.3, 1], mouthOpen: [0.55, 1] },
  },
  sadness: {
    pose: { ...both("browTilt", 1), ...both("browY", -0.1), ...both("lidTop", 0.35), gazeY: 0.5, mouthCurve: -0.9, mouthWide: -0.2 },
    owns: { brows: 1, lids: 0.6, gaze: 0.5, mouth: 0.6 },
    stages: { browTilt: [0, 0.6], mouthCurve: [0.15, 0.8], lidTop: [0.3, 1], gazeY: [0.4, 1] },
  },
  anger: {
    pose: { ...both("browY", -0.85), ...both("browTilt", -1), ...both("lidTop", 0.3), ...both("lidBot", 0.3), pupil: -0.15, mouthCurve: -0.7, mouthWide: 0.15, mouthOpen: 0.3 },
    owns: { brows: 1, lids: 0.7, gaze: 0.3, mouth: 0.7 },
    stages: { browTilt: [0, 0.5], browY: [0, 0.7], lidTop: [0.2, 0.8], lidBot: [0.3, 0.9], mouthCurve: [0.2, 0.8], mouthOpen: [0.7, 1] },
  },
  fear: {
    pose: { ...both("browY", 0.8), ...both("browTilt", 0.6), ...both("lidTop", -0.9), pupil: -0.3, mouthCurve: -0.45, mouthOpen: 0.45, mouthWide: 0.3 },
    owns: { brows: 0.8, lids: 1, gaze: 0.6, mouth: 0.6 },
    stages: { lidTop: [0, 0.6], browY: [0.1, 0.7], browTilt: [0.1, 0.7], mouthOpen: [0.5, 1], mouthWide: [0.3, 1] },
  },
  surprise: {
    pose: { ...both("browY", 1), ...both("lidTop", -1), pupil: -0.15, mouthOpen: 0.9, mouthWide: -0.4 },
    owns: { brows: 0.9, lids: 1, gaze: 0.3, mouth: 0.8 },
    stages: { browY: [0, 0.6], lidTop: [0.1, 0.7], mouthOpen: [0.35, 1], mouthWide: [0.35, 1] },
  },
  disgust: {
    pose: { ...both("browY", -0.5), ...both("browTilt", -0.35), ...both("lidBot", 0.6), ...both("lidTop", 0.2), mouthCurve: -0.55, mouthSkew: 0.7, mouthWide: -0.1, mouthOpen: 0.15 },
    owns: { brows: 0.5, lids: 0.5, gaze: 0, mouth: 0.9 },
    stages: { mouthSkew: [0, 0.6], lidBot: [0.2, 0.8], mouthCurve: [0.2, 0.9], mouthOpen: [0.7, 1] },
  },
  suspicion: {
    pose: { browYL: -0.75, browYR: 0.7, browTiltL: -0.5, lidTopL: 0.55, lidTopR: 0.3, ...both("lidBot", 0.5), gazeX: 0.9, mouthCurve: -0.1, mouthWide: -0.35, mouthSkew: 0.25 },
    owns: { brows: 0.9, lids: 1, gaze: 1, mouth: 0.3 },
    stages: { lidTop: [0, 0.6], lidBot: [0, 0.6], gazeX: [0.15, 0.7], browY: [0.3, 1], browTilt: [0.3, 1] },
  },
  // Embarrassment's display, less the head and the hand: the eyes down and aside first,
  // a small smile with the lips pressed, the lids narrowed, and the blush last.
  shyness: {
    pose: { gazeY: 0.75, gazeX: -0.45, ...both("lidTop", 0.3), ...both("lidBot", 0.25), mouthCurve: 0.45, mouthWide: -0.4, blush: 1 },
    owns: { brows: 0.1, lids: 0.6, gaze: 1, mouth: 0.5, cheeks: 1 },
    stages: { gazeY: [0, 0.45], gazeX: [0.1, 0.55], lidTop: [0.1, 0.7], lidBot: [0.2, 0.8], mouthCurve: [0.2, 0.8], mouthWide: [0.2, 0.8], blush: [0.4, 1] },
  },
};

// What two emotions together add that neither has alone: a pose's worth of
// change, weighed by the product of the two intensities (a "combination shape").
const CORRECTIVES = [
  { of: ["joy", "suspicion"], name: "sly", pose: { mouthOpen: -0.6, mouthSkew: 0.8, mouthWide: -0.15, browYR: 0.15 } },
  { of: ["joy", "sadness"], name: "bittersweet", pose: { mouthOpen: -0.6, mouthWide: -0.2, mouthCurve: -0.3, ...both("lidBot", -0.2) } },
  { of: ["joy", "anger"], name: "gloating", pose: { mouthWide: 0.25, mouthOpen: 0.15, ...both("lidBot", 0.2) } },
  { of: ["joy", "shyness"], name: "bashful", pose: { mouthOpen: -0.6, mouthWide: -0.35, mouthCurve: -0.2 } },
];

// How much sharper than a plain weighted mean the stronger claim wins a region.
const SHARP = 3;

const NEUTRAL = Object.fromEntries(Object.keys(PARAMS).map((name) => [name, 0]));

function eased(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

// How far a feature is in at intensity w: evenly, or over its own stretch.
function amount(w, stretch, staged) {
  return staged ? eased((w - stretch[0]) / (stretch[1] - stretch[0])) : w;
}

function contributions(weights, staged) {
  const list = [];
  for (const [name, w] of Object.entries(weights)) {
    if (!(w > 0)) continue;
    const emotion = EMOTIONS[name];
    const adds = {};
    for (const [param, full] of Object.entries(emotion.pose)) {
      const stretch = emotion.stages[param] ?? emotion.stages[param.replace(/[LR]$/, "")] ?? [0, 1];
      adds[param] = full * amount(w, stretch, staged);
    }
    list.push({ name, w, adds, owns: emotion.owns });
  }
  return list;
}

// Past 0.8 of its range a value is bent towards the range's end, never over it.
function soft(value, low, high) {
  const limit = value < 0 ? -low : high;
  if (limit === 0) return 0;
  const knee = 0.8;
  const x = Math.abs(value) / limit;
  const y = x <= knee ? x : knee + (1 - knee) * Math.tanh((x - knee) / (1 - knee));
  return Math.sign(value) * y * limit;
}

// The face of several emotions at once, each at its intensity (0 to 1).
//   mode "mix": the weighted mean of the poses (linear interpolation);
//   mode "sum": the poses added, each scaled by its intensity;
//   mode "rules": each region goes to who claims it most, the pairs' correctives
//   are added, and every value is bent into its range.
function combine(weights, { mode = "rules", staged = true, correctives = true } = {}) {
  const list = contributions(weights, staged);
  const total = list.reduce((sum, e) => sum + e.w, 0);
  const face = { ...NEUTRAL };
  for (const [param, [region]] of Object.entries(PARAMS)) {
    const added = list.reduce((sum, e) => sum + (e.adds[param] ?? 0), 0);
    if (mode === "sum") face[param] = added;
    else if (mode === "mix") face[param] = added / Math.max(1, total);
    else {
      const claims = list.map((e) => (e.w * (e.owns[region] ?? 0)) ** SHARP);
      const all = claims.reduce((sum, claim) => sum + claim, 0);
      face[param] = all > 0 ? list.reduce((sum, e, i) => sum + (claims[i] / all) * (e.adds[param] ?? 0), 0) : added;
    }
  }
  if (mode !== "rules") return face;
  if (correctives) {
    for (const { of: [a, b], pose } of CORRECTIVES) {
      const weight = (weights[a] ?? 0) * (weights[b] ?? 0);
      if (weight > 0) for (const [param, change] of Object.entries(pose)) face[param] += weight * change;
    }
  }
  for (const [param, [, low, high]] of Object.entries(PARAMS)) face[param] = soft(face[param], low, high);
  return face;
}

// A face between two faces: every feature at once (t), or each region over its
// own part of the change, the brows first and the mouth last.
function between(from, to, t, staggered) {
  const starts = { brows: 0, lids: 0.1, gaze: 0.1, mouth: 0.3, cheeks: 0.3 };
  const face = {};
  for (const [param, [region]] of Object.entries(PARAMS)) {
    const at = staggered ? eased((t - starts[region]) / 0.6) : t;
    face[param] = from[param] + (to[param] - from[param]) * at;
  }
  return face;
}

const HEAD = "#f2a33a";
const LINE = "#a8641a";
const BROW = "#6b3a10";
const DARK = "#2b2d42";
const MOUTH = "#5b2333";
const BLUSH = "#e4502f";

let serial = 0;
const n = (value) => Math.round(value * 100) / 100;

// The face as an SVG group, 200 by 212 units around its middle, scaled to `size`.
function drawFace(face, { x = 0, y = 0, size = 200 } = {}) {
  const id = `face${++serial}`;
  const out = [`<g transform="translate(${n(x)} ${n(y)}) scale(${n(size / 200)})">`];
  out.push(`<rect x="-100" y="-112" width="200" height="212" rx="74" fill="${HEAD}"/>`);
  const blush = Math.min(1, Math.max(0, face.blush));
  if (blush > 0.02) {
    for (const s of [-1, 1]) out.push(`<ellipse cx="${s * 64}" cy="24" rx="20" ry="11" fill="${BLUSH}" opacity="${n(blush * 0.6)}"/>`);
  }
  for (const [side, s] of [["L", -1], ["R", 1]]) {
    const ex = s * 42;
    const ey = -20;
    const top = face["lidTop" + side];
    const wide = Math.max(0, -top);
    const shut = Math.max(0, top);
    const rx = 24 * (1 + 0.2 * wide);
    const ry = 30 * (1 + 0.25 * wide);
    const tilt = face["browTilt" + side];
    out.push(`<clipPath id="${id}${side}"><ellipse cx="${ex}" cy="${ey}" rx="${n(rx + 2)}" ry="${n(ry + 2)}"/></clipPath>`);
    out.push(`<ellipse cx="${ex}" cy="${ey}" rx="${n(rx)}" ry="${n(ry)}" fill="#ffffff"/>`);
    out.push(`<g clip-path="url(#${id}${side})">`);
    const scale = 1 + 0.35 * face.pupil;
    out.push(`<ellipse cx="${n(ex + face.gazeX * 12)}" cy="${n(ey + 3 + face.gazeY * 12)}" rx="${n(10 * scale)}" ry="${n(13 * scale)}" fill="${DARK}"/>`);
    if (shut > 0.02) {
      const edge = ey - ry + shut * 2 * ry * 0.92;
      const slant = -tilt * 8 * 0.5;
      const inner = edge + slant;
      const outer = edge - slant;
      const [left, right] = s < 0 ? [outer, inner] : [inner, outer];
      out.push(`<polygon points="${ex - 44},${n(ey - ry - 20)} ${ex + 44},${n(ey - ry - 20)} ${ex + 44},${n(right)} ${ex - 44},${n(left)}" fill="${HEAD}"/>`);
      out.push(`<line x1="${ex - 44}" y1="${n(left)}" x2="${ex + 44}" y2="${n(right)}" stroke="${LINE}" stroke-width="3.5"/>`);
    }
    const bottom = face["lidBot" + side];
    if (bottom > 0.02) {
      const r = 46;
      out.push(`<circle cx="${ex}" cy="${n(ey + ry + r - bottom * ry * 0.95)}" r="${r}" fill="${HEAD}" stroke="${LINE}" stroke-width="3.5"/>`);
    }
    out.push(`</g>`);
    const by = -66 - face["browY" + side] * 13 - wide * 3;
    const innerX = ex - s * 25;
    const outerX = ex + s * 25;
    const innerY = by - tilt * 13;
    const outerY = by + tilt * 7;
    const arch = 5 + Math.max(0, face["browY" + side]) * 5;
    out.push(`<path d="M${outerX} ${n(outerY)} Q${ex} ${n((innerY + outerY) / 2 - arch)} ${innerX} ${n(innerY)}" fill="none" stroke="${BROW}" stroke-width="9" stroke-linecap="round"/>`);
  }
  const my = 50;
  const half = 34 * (1 + 0.6 * face.mouthWide);
  const curve = face.mouthCurve;
  const open = Math.max(0, face.mouthOpen);
  const leftY = my - (curve * 15 - face.mouthSkew * 9);
  const rightY = my - (curve * 15 + face.mouthSkew * 9);
  const round = 1 - Math.min(1, Math.abs(curve));
  const upper = my + curve * 11 - open * round * 16;
  const lower = my + curve * 11 + open * 62;
  out.push(`<path d="M${n(-half)} ${n(leftY)} Q0 ${n(upper)} ${n(half)} ${n(rightY)} Q0 ${n(lower)} ${n(-half)} ${n(leftY)} Z" fill="${MOUTH}" stroke="${MOUTH}" stroke-width="7" stroke-linejoin="round"/>`);
  out.push(`</g>`);
  return out.join("");
}

export { PARAMS, EMOTIONS, CORRECTIVES, NEUTRAL, combine, between, drawFace };
