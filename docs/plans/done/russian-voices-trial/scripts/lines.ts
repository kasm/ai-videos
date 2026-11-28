// A trial, not part of the tool: the said lines of cartoons/videos/m4-ru.yaml, each as the three texts a voice is
// tried on, and Supertonic's own voice of it as the video has it today.
//   none  no mark at all
//   tool  the tool's marks, as Supertonic is given the line today: a homograph's, and the writer's
//   all   every word marked, by RUAccent as its README runs it (the earlier trial's port, ../../stress-sources)
// A mark is the tool's: an acute right after the stressed vowel. Writes ../lines.json, and copies each line's
// voice from the tool's voice cache to ../listen/supertonic/<line>.wav.
//   node lines.ts
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { markerIn } from "../../../src/marks.ts";
import { STRESS, lineWords, unstressed, withStress } from "../../../src/stress.ts";
import { RuAccent } from "../../stress-sources/scripts/ruaccent.ts";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const root = path.join(here, "../../..");
const compiled = JSON.parse(readFileSync(path.join(root, "cartoons/.cache/m4-ru/compiled.json"), "utf8")) as {
  scenes: { lines: { line: number; who: string; action: string; text?: string; file?: string; frames: number }[] }[];
};
const written = readFileSync(path.join(root, "cartoons/videos/m4-ru.yaml"), "utf8").split(/\r?\n/);
const VOICES: Record<string, string> = { narrator: "ru_f1", vitalik: "ru_m1", sergey: "ru_m3", wife: "ru_f5", crowd: "ru_f2" };

const mark = markerIn(path.join(root, ".cache/models"));
const ruaccent = new RuAccent("ruaccent-turbo");
await ruaccent.load();

export type Line = { line: number; who: string; voice: string; none: string; tool: string; all: string; supertonic: string; seconds: number };
const out: Line[] = [];
mkdirSync(path.join(here, "../listen/supertonic"), { recursive: true });
for (const said of compiled.scenes.flatMap((s) => s.lines).filter((l) => l.action === "say")) {
  const row = written[said.line - 1]!;
  const text = row.slice(row.indexOf(":") + 1).trim();
  const none = unstressed(text);
  const tool = (await mark(text, "ru")).text;
  if (tool !== said.text) throw new Error(`line ${said.line}: the tool marks «${tool}», the video has «${said.text}»`);
  // RUAccent's answers are for the words of the bare line, in order: the same words lineWords finds.
  const answers = await ruaccent.mark(none);
  const words = lineWords(none);
  if (answers.length !== words.length) throw new Error(`line ${said.line}: ${answers.length} answers for ${words.length} words`);
  let all = none;
  for (let k = words.length - 1; k >= 0; k--) {
    const w = words[k]!;
    all = all.slice(0, w.from) + withStress(w.bare, answers[k]!.stressed) + all.slice(w.to);
  }
  // What the writer marked stays as written, in every marked text.
  for (const w of lineWords(text).filter((w) => w.marked)) {
    const at = lineWords(all).find((a) => a.bare === w.bare)!;
    all = all.slice(0, at.from) + text.slice(w.from, w.to) + all.slice(at.to);
  }
  const file = `supertonic/${said.line}.wav`;
  copyFileSync(path.join(root, ".cache/tts", said.file!), path.join(here, "../listen", file));
  out.push({ line: said.line, who: said.who, voice: VOICES[said.who]!, none, tool, all, supertonic: file, seconds: Math.round((said.frames / 30) * 100) / 100 });
  console.log(`${String(said.line).padStart(3)} ${said.who.padEnd(8)} ${none}\n${" ".repeat(13)}${tool}\n${" ".repeat(13)}${all}`);
}
writeFileSync(path.join(here, "../lines.json"), JSON.stringify(out, null, 1));
const count = (key: "tool" | "all") => out.flatMap((l) => lineWords(l[key])).filter((w) => w.marked).length;
console.log(`${out.length} lines, ${out.flatMap((l) => lineWords(l.none)).length} words; marked: ${count("tool")} by the tool, ${count("all")} of every word`);
