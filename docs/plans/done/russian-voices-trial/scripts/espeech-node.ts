// A trial, not part of the tool: ESpeech-TTS-1 RL-V2 said from Node, with no Python, by the tool's own
// onnxruntime-node. The model is three ONNX graphs, exported once in Python by DakeQQ/F5-TTS-ONNX's script
// (scripts/espeech-export.cmd): the reference and the text made ready, one step of the sampling, and the sound.
// What f5-tts does around the model in Python is done here: the text as the vocabulary's numbers, the line's length
// from the reference's pace, the starting noise (drawn here from the line's number, so a line is the same in every
// run), the steps one after another, and the WAV. The text, a + before each stressed vowel, is what Python was given.
//   node espeech-node.ts --check                         its symbols and lengths against Python's, for all 51 lines
//   node espeech-node.ts [--nfe 48] [--provider cpu|dml] [--voice reader] [--lines 13,49,58,60,61] [--out espeech-node-48]
// Writes ../listen/<out>/<voice>/all/<line>.wav and ../<out>.times.json.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as ort from "onnxruntime-node";
import { encodeWav, readWav } from "../../../src/tts.ts";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const root = path.join(here, "..");
const arg = (name: string, otherwise: string): string => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? otherwise : process.argv[at + 1]!;
};
const voice = arg("voice", "reader");
const nfe = Number(arg("nfe", "48"));
const provider = arg("provider", "cpu");
const out = arg("out", `espeech-node-${nfe}${provider === "cpu" ? "" : `-${provider}`}`);
const only = arg("lines", "13,49,58,60,61").split(",").map(Number);
const HOP = 256, MELS = 100, RATE = 24000;

const ACUTE = "́";
/** The tool's mark, an acute after the vowel, as ESpeech's: a + before it. */
const plus = (text: string): string => text.replace(new RegExp(`([аеёиоуыэюя])${ACUTE}`, "giu"), "+$1");
const bytes = (text: string): number => Buffer.byteLength(text, "utf8");

/**
 * A text as the model's symbols, as f5-tts's convert_char_to_pinyin gives them for a text with no Chinese: each
 * character one symbol, and a space put before a run of two or more of the characters its word splitter keeps
 * together (Latin letters, digits, + # & . _ % -), unless a space, a colon or a quote is before it.
 */
function symbolsOf(text: string): string[] {
  const symbols: string[] = [];
  const mended = text.replace(/;/g, ",").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  for (const piece of mended.match(/[A-Za-z0-9+#&._%-]+|[\s\S]/gu) ?? []) {
    if (piece.length > 1 && symbols.length && !" :'\"".includes(symbols.at(-1)!)) symbols.push(" ");
    symbols.push(...piece);
  }
  return symbols;
}

/** A reference's text as f5-tts gives it to the model: ended with a full stop and a space, then one space more. */
function refTextOf(text: string): string {
  let ended = text.endsWith(". ") || text.endsWith("。") ? text : text.endsWith(".") ? `${text} ` : `${text}. `;
  if (bytes(ended.at(-1)!) === 1) ended += " ";
  return ended;
}

// A row of the vocabulary is a symbol, its number the row's; the file's rows end with CR LF, which Python reads as one.
const vocab = new Map(readFileSync(path.join(root, "onnx/espeech/vocab.txt"), "utf8").split(/\r?\n/).map((row, i) => [row, i] as const));
const idsOf = (symbols: string[]): number[] => symbols.map((s) => vocab.get(s) ?? 0);

type Line = { line: number; all: string };
type Expected = { ref_text: string; ref_frames: number; wav: string; lines: Record<string, { text: string; ids: number[]; frames: number }> };
const lines = JSON.parse(readFileSync(path.join(root, "lines.json"), "utf8")) as Line[];
const expected = JSON.parse(readFileSync(path.join(root, `onnx/espeech/expected-${voice}.json`), "utf8")) as Expected;
const ref = await readWav(path.join(root, `refs/${voice}-f5.wav`));
if (ref.sampleRate !== RATE) throw new Error(`the reference is at ${ref.sampleRate} Hz, not ${RATE}`);
const refText = refTextOf(plus((JSON.parse(readFileSync(path.join(root, `refs/${voice}.json`), "utf8")) as { all: string }).all));
const refFrames = Math.floor(ref.samples.length / HOP);

/** What a line asks of the model: its numbers in the vocabulary, with the reference's before them, and its frames. */
function asked(line: Line): { text: string; ids: number[]; frames: number } {
  const text = plus(line.all);
  const speed = bytes(text) < 10 ? 0.3 : 1; // f5-tts gives a very short text three times its length
  return { text, ids: idsOf(symbolsOf(refText + text)), frames: refFrames + Math.trunc(((refFrames / bytes(refText)) * bytes(text)) / speed) };
}

// The same numbers as Python's, for every line: the text's and the length's.
let differ = 0;
if (refText !== expected.ref_text || refFrames !== expected.ref_frames) throw new Error(`the reference differs from Python's: «${refText}» ${refFrames}, «${expected.ref_text}» ${expected.ref_frames}`);
for (const line of lines) {
  const mine = asked(line), theirs = expected.lines[String(line.line)]!;
  if (mine.text !== theirs.text || mine.frames !== theirs.frames || mine.ids.join() !== theirs.ids.join()) {
    differ++;
    console.log(`line ${line.line} differs from Python's: ${mine.frames} frames against ${theirs.frames}, ${mine.ids.length} symbols against ${theirs.ids.length}`);
  }
}
console.log(`${lines.length} lines: ${differ} whose symbols or length differ from Python's`);
if (differ) process.exit(1);
if (process.argv.includes("--check")) process.exit(0);

/** Normal noise drawn from a seed (mulberry32, Box and Muller): the same numbers in every run. */
function noiseOf(seed: number, length: number): Float32Array {
  let a = seed >>> 0;
  const uniform = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const noise = new Float32Array(length);
  for (let i = 0; i < length; i += 2) {
    const r = Math.sqrt(-2 * Math.log(1 - uniform())), angle = 2 * Math.PI * uniform();
    noise[i] = r * Math.cos(angle);
    if (i + 1 < length) noise[i + 1] = r * Math.sin(angle);
  }
  return noise;
}

const folder = path.join(root, `onnx/espeech/nfe${nfe}`);
const graph = (name: string): string => {
  const file = path.join(folder, `${name}.onnx`);
  if (!existsSync(file)) throw new Error(`${file} is not there: scripts\\espeech-export.cmd makes it`);
  return file;
};
const began = performance.now();
const preprocess = await ort.InferenceSession.create(graph("F5_Preprocess"));
// The sound's graph stays on the CPU: on DirectML, the exporter's own script says, it gives silence.
const decode = await ort.InferenceSession.create(graph("F5_Decode"));
// --static: the sampling's graph is loaded anew for each line, its one free size (the line's frames) fixed, which
// lets a GPU provider plan the whole graph; the loading is then part of the line's time.
const fixed = process.argv.includes("--static");
const options = (length?: number): ort.InferenceSession.SessionOptions => ({
  executionProviders: [provider],
  ...(provider === "dml" ? { enableMemPattern: false, executionMode: "sequential" as const } : {}),
  ...(length ? { freeDimensionOverrides: { max_duration: length } } : {}),
});
let transformer = await ort.InferenceSession.create(graph("F5_Transformer"), options());
const loaded = (performance.now() - began) / 1000;
/** How long each step of the last line said took, ms. */
let steps: number[] = [];
console.log(`loaded in ${loaded.toFixed(1)} s (${provider}, ${nfe} steps); inputs: ${preprocess.inputNames}; ${transformer.inputNames}; ${decode.inputNames}`);

/** One line said: its samples at 24 kHz. */
async function say(line: Line): Promise<Float32Array> {
  const { ids, frames } = asked(line);
  const length = Math.max(Math.max(ids.length, refFrames + 1) + 1, frames);
  const ready = await preprocess.run({
    audio: new ort.Tensor("float32", ref.samples, [1, 1, ref.samples.length]),
    text_ids: new ort.Tensor("int32", Int32Array.from(ids), [1, ids.length]),
    max_duration: new ort.Tensor("int64", BigInt64Array.of(BigInt(length)), [1]),
  });
  let noise: ort.Tensor = new ort.Tensor("float32", noiseOf(line.line, length * MELS), [1, length, MELS]);
  if (fixed) {
    await transformer.release();
    transformer = await ort.InferenceSession.create(graph("F5_Transformer"), options(length));
  }
  steps = [];
  for (let step = 0; step < nfe; step++) {
    const from = performance.now();
    const got = await transformer.run({
      noise, rope_cos: ready.rope_cos!, rope_sin: ready.rope_sin!, cat_mel_text: ready.cat_mel_text!, cat_mel_text_drop: ready.cat_mel_text_drop!,
      time_step: new ort.Tensor("int32", Int32Array.of(step), [1]),
    });
    noise = got.denoised!;
    steps.push(Math.round(performance.now() - from));
  }
  const sound = await decode.run({ denoised: noise, ref_signal_len: ready.ref_signal_len!, rms_scale: ready.rms_scale!, ref_mel_tail: ready.ref_mel_tail! });
  // The sound's graph gives two frames more than Vocos does in Python, and they are no sound: a burst at full scale
  // (espeech_stages.py). The line ends where Python's does: a frame less than the mel's frames after the reference.
  return (sound.output_audio!.data as Float32Array).slice(0, (length - refFrames - 1) * HOP);
}

const sha = (buffer: Buffer): string => createHash("sha256").update(buffer).digest("hex").slice(0, 16);
const times: Record<string, { took: number; seconds: number; text: string }> = {};
const said = new Map<number, string>();
mkdirSync(path.join(root, "listen", out, voice, "all"), { recursive: true });
for (const line of lines.filter((l) => only.includes(l.line))) {
  const from = performance.now();
  const samples = await say(line);
  const took = Math.round(performance.now() - from) / 1000;
  const wav = encodeWav(samples, RATE);
  writeFileSync(path.join(root, "listen", out, voice, "all", `${line.line}.wav`), wav);
  said.set(line.line, sha(wav));
  const seconds = Math.round((samples.length / RATE) * 100) / 100;
  times[`${voice}/all/${line.line}`] = { took, seconds, text: plus(line.all) };
  const later = steps.slice(1).sort((a, b) => a - b);
  console.log(`${voice}/all/${line.line}: ${took.toFixed(1)} s for ${seconds.toFixed(1)} s (${asked(line).frames} frames; the first step ${steps[0]} ms, the others ${later[later.length >> 1]} ms)  ${plus(line.all)}`);
}
writeFileSync(path.join(root, `${out}.times.json`), JSON.stringify(times, null, 1));

// The first two said again, in this run: the same bytes?
for (const line of lines.filter((l) => only.includes(l.line)).slice(0, 2)) {
  const again = sha(encodeWav(await say(line), RATE));
  console.log(`  line ${line.line} said again: ${said.get(line.line)} ${again} ${again === said.get(line.line) ? "the same bytes" : "DIFFERENT"}`);
}
const took = Object.values(times).map((t) => t.took).sort((a, b) => a - b);
const sound = Object.values(times).reduce((s, t) => s + t.seconds, 0);
console.log(`${took.length} lines, ${provider}, ${nfe} steps: a line takes ${took[took.length >> 1]} s (median, ${took[0]} to ${took.at(-1)}), ${(took.reduce((s, t) => s + t, 0) / sound).toFixed(2)} s per second of sound; loading ${loaded.toFixed(1)} s`);
console.log(`hashes: ${[...said].map(([n, h]) => `${n}:${h}`).join(" ")}`);
