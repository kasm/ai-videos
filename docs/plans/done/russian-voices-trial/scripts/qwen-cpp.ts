// A trial, not part of the tool: the Qwen3-TTS stress fine-tune with no Python, by qwentts.cpp's `qwen-tts` (built by
// build-qwentts.cmd, for the CPU), from the GGUF files convert.py made of it (src/qwentts.cpp/models). It says lines
// of ../lines.json, each a call of the program, as the tool would start it: the text on its stdin, the reference as a
// WAV and its text with no mark, the line's number as the seed. The texts are those Python was given (qwen_py.py).
// First it makes the 8-bit files with the project's `quantize`, when they are not there.
// Writes ../listen/qwen-cpp/<voice>/<way>/<line>.wav, ../qwen-cpp.times.json (a call's whole time, the program's
// loading too), each call's own log in ../logs/qwen-cpp/, and says whether five lines said again are the same bytes.
//   node qwen-cpp.ts [--voices supertonic] [--ways all] [--lines 13,15] [--quant Q8_0]
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const root = path.join(here, "..");
const repo = path.join(root, "src/qwentts.cpp");
const arg = (name: string, otherwise: string): string => {
  const at = process.argv.indexOf(`--${name}`);
  return at < 0 ? otherwise : process.argv[at + 1]!;
};
const voices = arg("voices", "supertonic").split(",");
const ways = arg("ways", "all").split(",");
const only = new Set(arg("lines", "").split(",").filter(Boolean).map(Number));
const quant = arg("quant", "Q8_0");

/** A program of the build: Ninja puts it in the build's folder, Visual Studio's own generator in Release under it. */
const program = (name: string): string => {
  const found = [`build-cpu/${name}.exe`, `build-cpu/Release/${name}.exe`].map((p) => path.join(repo, p)).find(existsSync);
  if (!found) throw new Error(`${name}.exe is not built: run scripts\\build-qwentts.cmd first`);
  return found;
};
const model = (part: string): string => {
  const file = path.join(repo, `models/${part}-${quant}.gguf`);
  if (existsSync(file)) return file;
  const from = path.join(repo, `models/${part}-F32.gguf`);
  if (!existsSync(from)) throw new Error(`${from} is not there: convert.py makes it (scripts/convert-qwen.sh)`);
  console.log(`quantize ${part} to ${quant}`);
  const made = spawnSync(program("quantize"), [from, file, quant], { stdio: "inherit" });
  if (made.status !== 0) throw new Error(`quantize failed for ${part}`);
  return file;
};

type Line = { line: number; none: string; tool: string; all: string };
type Times = Record<string, { took: number; seconds: number; text: string }>;
const lines = (JSON.parse(readFileSync(path.join(root, "lines.json"), "utf8")) as Line[]).filter((l) => !only.size || only.has(l.line));
const python = JSON.parse(readFileSync(path.join(root, "qwen-py.times.json"), "utf8")) as Times;
const talker = model("qwen-talker-1.7b-base");
const codec = model("qwen-tokenizer-12hz");
const tts = program("qwen-tts");
mkdirSync(path.join(root, "logs/qwen-cpp"), { recursive: true });

/** One line said by one call of the program: how long the call took, and how long the sound is. */
function say(voice: string, way: string, line: Line, folder: string): { took: number; seconds: number; text: string } {
  const text = python[`${voice}/${way}/${line.line}`]?.text ?? line[way as "none" | "tool" | "all"];
  const out = path.join(root, "listen", folder, voice, way, `${line.line}.wav`);
  mkdirSync(path.dirname(out), { recursive: true });
  const refText = path.join(root, `refs/${voice}.txt`);
  if (!existsSync(refText)) writeFileSync(refText, (JSON.parse(readFileSync(path.join(root, `refs/${voice}.json`), "utf8")) as { none: string }).none);
  const began = performance.now();
  const ran = spawnSync(tts, ["--model", talker, "--codec", codec, "--ref-wav", path.join(root, `refs/${voice}.wav`), "--ref-text", refText, "--lang", "Russian", "--seed", String(line.line), "-o", out],
    { input: text, encoding: "utf8", maxBuffer: 1 << 28 });
  const took = Math.round(performance.now() - began) / 1000;
  writeFileSync(path.join(root, "logs/qwen-cpp", `${folder}-${voice}-${way}-${line.line}.log`), `${ran.stdout}\n${ran.stderr}`);
  if (ran.status !== 0 || !existsSync(out)) throw new Error(`qwen-tts failed on line ${line.line} (exit ${ran.status}): ${ran.stderr.split("\n").filter((r) => /ERROR|FATAL/.test(r)).join(" ") || ran.stderr.slice(-400)}`);
  // The sound's seconds as the program says them; else from the file's size (16 bits, mono, 24 kHz, a 44-byte header).
  const wrote = ran.stderr.match(/Wrote \d+ samples \(([\d.]+) s\)/);
  const seconds = wrote ? Number(wrote[1]) : Math.round(((readFileSync(out).length - 44) / 2 / 24000) * 100) / 100;
  console.log(`${voice}/${way}/${line.line}: ${took.toFixed(1)} s for ${seconds.toFixed(1)} s  ${text}`);
  return { took, seconds, text };
}

const timesFile = path.join(root, "qwen-cpp.times.json");
const times: Times = existsSync(timesFile) ? (JSON.parse(readFileSync(timesFile, "utf8")) as Times) : {};
for (const voice of voices) {
  for (const way of ways) {
    for (const line of lines) {
      if (way === "tool" && line.tool === line.none) continue;
      times[`${voice}/${way}/${line.line}`] = say(voice, way, line, "qwen-cpp");
      writeFileSync(timesFile, JSON.stringify(times, null, 1));
    }
  }
}

// Five lines said again: the same bytes?
const sha = (file: string): string => createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16);
const again = lines.filter((l) => [13, 49, 58, 60, 61].includes(l.line));
let same = 0;
const summary: string[] = [];
for (const line of again) {
  say(voices[0]!, ways[0]!, line, "qwen-cpp-again");
  const [a, b] = ["qwen-cpp", "qwen-cpp-again"].map((folder) => sha(path.join(root, "listen", folder, voices[0]!, ways[0]!, `${line.line}.wav`)));
  summary.push(`line ${line.line}: ${a} ${b} ${a === b ? "the same bytes" : "DIFFERENT"}`);
  same += a === b ? 1 : 0;
}
const took = Object.values(times).map((t) => t.took).sort((a, b) => a - b);
const sound = Object.values(times).reduce((s, t) => s + t.seconds, 0);
summary.push(`${took.length} lines by ${path.basename(talker)}; a call takes ${took[took.length >> 1]} s (median, ${took[0]} to ${took.at(-1)}), ${(took.reduce((s, t) => s + t, 0) / sound).toFixed(2)} s per second of sound; said again: ${same} of ${again.length} the same bytes`);
writeFileSync(path.join(root, "qwen-cpp.summary.txt"), `${summary.join("\n")}\n`);
console.log(summary.join("\n"));
