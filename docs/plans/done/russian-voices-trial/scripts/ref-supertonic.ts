// A trial, not part of the tool: a reference voice made from a line Supertonic says. The line is said by ru_m1
// (Vitalik's voice in m4-ru) as a video's line is: with the tool's marks, at the video's speed. Writes
// ../refs/supertonic.wav (24 kHz, mono, 16 bits, as both models read a reference) and its text, ../refs/supertonic.json:
// with no mark, with the tool's marks and with every word marked.
//   node ref-supertonic.ts
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { markerIn } from "../../../src/marks.ts";
import { lineWords, withStress } from "../../../src/stress.ts";
import { SupertonicProvider } from "../../../src/supertonic.ts";
import { encodeWav } from "../../../src/tts.ts";
import { RuAccent } from "../../stress-sources/scripts/ruaccent.ts";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const MODELS = path.join(here, "../../../.cache/models");
const refs = path.join(here, "../refs");
mkdirSync(refs, { recursive: true });

const VOICE = "ru_m1";
const TEXT = process.argv[2] ?? "Сегодня утром я вышел на улицу пораньше, чтобы успеть на первый автобус. По дороге встретил старого знакомого.";

const tool = (await markerIn(MODELS)(TEXT, "ru")).text;
const ruaccent = new RuAccent("ruaccent-turbo");
await ruaccent.load();
const answers = await ruaccent.mark(TEXT);
const words = lineWords(TEXT);
let all = TEXT;
for (let k = words.length - 1; k >= 0; k--) all = all.slice(0, words[k]!.from) + withStress(words[k]!.bare, answers[k]!.stressed) + all.slice(words[k]!.to);

const audio = await new SupertonicProvider(MODELS).synth({ text: tool, voice: VOICE, speed: 1 });
const raw = path.join(refs, "supertonic-44k.wav");
writeFileSync(raw, encodeWav(audio.samples, audio.sampleRate));
execFileSync("ffmpeg", ["-y", "-v", "error", "-i", raw, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", "-bitexact", path.join(refs, "supertonic.wav")]);
const seconds = Math.round((audio.samples.length / audio.sampleRate) * 100) / 100;
writeFileSync(path.join(refs, "supertonic.json"), JSON.stringify({ voice: `Supertonic's ${VOICE}`, seconds, none: TEXT, tool, all }, null, 1));
console.log(`${seconds} s\n${TEXT}\n${tool}\n${all}`);
