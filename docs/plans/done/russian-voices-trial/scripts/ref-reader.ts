// A trial, not part of the tool: a reference voice from an open recording of a reader. One sentence of LibriVox's
// «Дворянское гнездо» (Turgenev, 1859), chapter 1, read by the volunteer "tovarisch": the recording is in the public
// domain (LibriVox; archive.org/details/dvoryanskoegnezdo_1906_librivox, its 128 kbps MP3, 44.1 kHz mono). Where the
// sentence is said was found by Whisper's word times (asr.py --words) and ffmpeg's silencedetect. Writes
// ../refs/reader.wav (24 kHz, mono, 16 bits) and its text, ../refs/reader.json, as ref-supertonic.ts does.
//   node ref-reader.ts
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { markerIn } from "../../../src/marks.ts";
import { lineWords, withStress } from "../../../src/stress.ts";
import { RuAccent } from "../../stress-sources/scripts/ruaccent.ts";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const refs = path.join(here, "../refs");
const FROM = 83.45, TO = 91.05;
const TEXT = "Марья Дмитриевна вышла за него по любви: он был недурён собою, умён и, когда хотел, очень любезен.";

execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", String(FROM), "-to", String(TO), "-i", path.join(refs, "librivox/dvoryanskoegnezdo_01_turgenev_128kb.mp3"),
  "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", "-bitexact", path.join(refs, "reader.wav")]);

const tool = (await markerIn(path.join(here, "../../../.cache/models"))(TEXT, "ru")).text;
const ruaccent = new RuAccent("ruaccent-turbo");
await ruaccent.load();
const answers = await ruaccent.mark(TEXT);
const words = lineWords(TEXT);
let all = TEXT;
for (let k = words.length - 1; k >= 0; k--) all = all.slice(0, words[k]!.from) + withStress(words[k]!.bare, answers[k]!.stressed) + all.slice(words[k]!.to);

const from = "LibriVox, «Дворянское гнездо», глава 1, читает tovarisch (общественное достояние)";
writeFileSync(path.join(refs, "reader.json"), JSON.stringify({ voice: "a LibriVox reader", seconds: Math.round((TO - FROM) * 100) / 100, from, none: TEXT, tool, all }, null, 1));
console.log(`${TO - FROM} s\n${TEXT}\n${tool}\n${all}`);
