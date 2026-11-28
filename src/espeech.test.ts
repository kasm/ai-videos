// ESpeech (espeech.ts) and the readers whose voices it speaks in (readers.ts), with no model: its voices, the
// clips in the repo, and what it says when it cannot speak. With what `setup` fetches on this disk, it says a
// line, the same in every run; with none, that test is passed over. What it says is heard: npm run video -- voices.
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { ESPEECH, ESPEECH_FILES, ESPEECH_VOICES, EspeechProvider, espeechLacks, isEspeechVoice, silent } from "./espeech.ts";
import { promptVoices } from "./prompt.ts";
import { Worker } from "./python.ts";
import { READERS, READERS_DIR, readerClips, readersKey } from "./readers.ts";
import { cachePaths, cacheRoot } from "./setup.ts";
import { STRESS, lineWords } from "./stress.ts";
import { SupertonicProvider } from "./supertonic.ts";
import { enginesIn, offeredVoices, spokenIn, toolVoices } from "./tts.ts";

const scratch = await mkdtemp(path.join(os.tmpdir(), "ai-videos-espeech-"));
after(() => rm(scratch, { recursive: true, force: true }));

test("its twelve voices are the readers', in Russian, and join the table", async () => {
  assert.equal(ESPEECH_VOICES.length, 12);
  assert.deepEqual(ESPEECH_VOICES[0], { name: "ru_espeech_m1", language: "ru", gender: "Male" });
  assert.deepEqual(ESPEECH_VOICES.at(-1), { name: "ru_espeech_f6", language: "ru", gender: "Female" });
  assert.ok(isEspeechVoice("ru_espeech_m6") && isEspeechVoice("ru_espeech_f1"));
  for (const not of ["ru_espeech_m7", "ru_espeech", "uk_espeech_m1", "ru_m1", "espeech_m1", "RU_ESPEECH_M1", "m1"]) assert.ok(!isEspeechVoice(not), not);

  const voices = await toolVoices();
  for (const voice of ESPEECH_VOICES) assert.equal(spokenIn(voices.find((one) => one.name === voice.name)!), "ru");
  const engines = enginesIn(scratch, path.join(scratch, "python"));
  assert.ok(engines("ru_espeech_f3") instanceof EspeechProvider);
  assert.equal(engines("ru_espeech_m1"), engines("ru_espeech_f3"));
  assert.ok(engines("ru_m1") instanceof SupertonicProvider);
});

test("a new video is not offered them: a story's prompt has the voices that need no Python", async () => {
  const offered = await offeredVoices();
  assert.equal(offered.length, 48);
  assert.ok(!offered.some((voice) => isEspeechVoice(voice.name)));
  assert.deepEqual((await promptVoices("ru")).map((voice) => voice.name), ["ru_f1", "ru_f2", "ru_f3", "ru_f4", "ru_f5", "ru_m1", "ru_m2", "ru_m3", "ru_m4", "ru_m5"]);
});

test("each reader has a clip in the repo, with its text, every word of it marked, and where it is from", async () => {
  const clips = readerClips();
  assert.deepEqual(Object.keys(clips), [...READERS]);
  let pitch = 0;
  for (const reader of READERS) {
    const { text, source, file, from, to, reader: who, book } = clips[reader]!;
    // 16-bit mono PCM at 24 kHz, the sentence alone: five to ten seconds.
    const wav = await readFile(path.join(READERS_DIR, `${reader}.wav`));
    assert.equal(wav.toString("latin1", 0, 4) + wav.toString("latin1", 8, 12), "RIFFWAVE", reader);
    assert.deepEqual([wav.readUInt16LE(20), wav.readUInt16LE(22), wav.readUInt32LE(24), wav.readUInt16LE(34)], [1, 1, 24000, 16], reader);
    const seconds = wav.readUInt32LE(40) / 48000;
    assert.ok(seconds > 5 && seconds < 10, `${reader}: ${seconds} s`);
    assert.ok(Math.abs(seconds - (to - from)) < 0.01, `${reader}: ${seconds} s, and ${from} to ${to}`);
    // A word of two vowels or more has its stress mark; a ё says its own, and «-нибудь» has none (каку́ю-нибудь).
    for (const word of lineWords(text)) assert.ok(word.ends.length < 2 || word.marked || /ё/i.test(word.bare) || word.bare === "нибудь", `${reader}: ${word.bare} in "${text}"`);
    assert.ok(text.includes(STRESS) && who && book && file.endsWith(".mp3"), reader);
    assert.match(source, /^https:\/\/archive\.org\/details\/\w+_librivox$/, reader);
    // Each kind from the lowest voice: the six low ones, then the six high.
    if (reader === "f1") pitch = 170;
    assert.ok(clips[reader]!.pitch > pitch && (reader.startsWith("m") ? clips[reader]!.pitch < 170 : true), `${reader}: ${clips[reader]!.pitch} Hz`);
    pitch = clips[reader]!.pitch;
  }
  assert.match(readersKey(), /^[0-9a-f]{64}$/);
});

test("a line's cache key names the model, what runs it, and the readers' clips", () => {
  const { id } = new EspeechProvider(scratch, path.join(scratch, "python"));
  assert.match(id, /^espeech-tts-1-rlv2-f582b6e-f5-tts-1\.2\.0-torch-[\d.]+\+cu\d+-ruaccent-1\.6\.0-b78ae5e-48-steps-0\.8s-least-seeded-readers-[0-9a-f]{12}$/);
  assert.ok(id.endsWith(readersKey().slice(0, 12)));
});

test("with its files or Python's packages missing it says which, rather than fetch them, and it refuses a voice it lacks first", async () => {
  const models = path.join(scratch, "models");
  const python = path.join(scratch, "python");
  const lacks = espeechLacks(models, python);
  assert.deepEqual(lacks, [
    `the voice model (${ESPEECH}): none of its 3 files in ${path.join(models, "ESpeech", "ESpeech-TTS-1_RL-V2")}`,
    `the vocoder of ESpeech's voices (charactr/vocos-mel-24khz): none of its 3 files in ${path.join(models, "charactr", "vocos-mel-24khz")}`,
    `RUAccent's dictionary and its other models (ruaccent/accentuator): none of its 26 files in ${path.join(models, "ruaccent", "accentuator")}`,
    `Python's packages for the Russian voices that are a reader's: none in ${python}`,
  ]);
  assert.deepEqual(ESPEECH_FILES.map((pinned) => Object.keys(pinned.files).length), [3, 3, 26]);
  const provider = new EspeechProvider(models, python);
  await assert.rejects(provider.synth({ text: "Привет.", voice: "ru_espeech_m9", speed: 1 }), /Unknown voice "ru_espeech_m9"/);
  await assert.rejects(
    provider.synth({ text: "Привет.", voice: "ru_espeech_m1", speed: 1 }),
    (err: Error) => err.message.startsWith(`ESpeech's voices are not complete on this disk:\n  - ${lacks[0]}\n`) && err.message.includes(`\n  - ${lacks[3]}\n`) && /Run "npm run video -- setup"/.test(err.message),
  );
});

test("a line that comes out silent is said again, by another draw of its noise, and one that stays silent is refused", async () => {
  const tone = Float32Array.from({ length: 2400 }, (_, i) => 0.3 * Math.sin(i / 8));
  assert.ok(!silent(tone, 24000));
  assert.ok(silent(new Float32Array(24000), 24000));
  // A hiss is no speech, and neither is a click of 20 ms in a second of nothing.
  assert.ok(silent(Float32Array.from({ length: 24000 }, (_, i) => 0.01 * Math.sin(i)), 24000));
  assert.ok(silent(Float32Array.from({ length: 24000 }, (_, i) => (i < 480 ? 0.5 : 0)), 24000));

  // A program that talks as ESpeech's does: silent for a line's first two draws, a tenth of a second longer by each
  // draw it is asked; «Никогда.» it never says. A draw asked twice for one line is its mistake.
  const program = path.join(scratch, "silent.mjs");
  await writeFile(
    program,
    `import { createInterface } from "node:readline";
const say = (what) => console.log(JSON.stringify(what));
const wave = (count, level) => Buffer.from(Float32Array.from({ length: count }, (_, i) => level * Math.sin(i / 8)).buffer).toString("base64");
const seeds = new Map();
say({ ready: true, device: "test" });
for await (const line of createInterface({ input: process.stdin })) {
  const { voice, text, speed, seed } = JSON.parse(line);
  const drawn = seeds.get(text) ?? [];
  if (drawn.includes(seed)) say({ error: "the seed " + seed + " again" });
  else {
    seeds.set(text, [...drawn, seed]);
    const draws = drawn.length + 1;
    say({ rate: 24000, samples: wave(2400 * draws, draws > 2 && text !== "Никогда." ? 0.3 : 0.001), said: voice + " x" + speed });
  }
}
`,
  );
  const said: string[] = [];
  const provider = new EspeechProvider(scratch, scratch, (msg) => said.push(msg), () => new Worker(scratch, program, [], process.execPath, []));
  const { samples, sampleRate } = await provider.synth({ text: "Какие?", voice: "ru_espeech_f2", speed: 1 });
  assert.deepEqual([samples.length, sampleRate], [2400 * 3, 24000]);
  await assert.rejects(provider.synth({ text: "Никогда.", voice: "ru_espeech_f2", speed: 1 }), /^Error: ESpeech made no sound of "Никогда\." in ru_espeech_f2, in 5 draws of its noise: say it in other words, or give its speaker another voice$/);
  // It says when its program starts, and when it is ready: once.
  assert.equal(said.length, 2);
  assert.match(said.join("\n"), /^ {2}ESpeech's voices: Python is starting, and loads the model\n {2}ESpeech's voices: ready in \d+s, on test$/);
});

// The model itself, when setup has fetched it (AGENTS.md, "Offline"): passed over when it has not.
const paths = cachePaths(cacheRoot(path.resolve(import.meta.dirname, "..")));
const fetched = espeechLacks(paths.models, paths.python).length === 0;

test("it says a line in a reader's voice, the same in every run, and a line of one word too", { skip: fetched ? false : "ESpeech is not set up on this disk (npm run video -- setup)" }, async () => {
  const line = { text: "Стари́нный замок стоит на горе.", voice: "ru_espeech_m3", speed: 1 };
  // Each run its own program, as each command has.
  const first = await new EspeechProvider(paths.models, paths.python).synth(line);
  const run = new EspeechProvider(paths.models, paths.python);
  const again = await run.synth(line);
  assert.equal(first.sampleRate, 24000);
  // Five words: a second at least, and not half a minute.
  assert.ok(first.samples.length > 24000 && first.samples.length < 24000 * 30, `${first.samples.length} samples`);
  assert.ok(!silent(first.samples, 24000));
  assert.deepEqual(Buffer.from(again.samples.buffer), Buffer.from(first.samples.buffer));
  // A word that f5-tts would give 0.4 s has 0.8 s, and is heard.
  const short = await run.synth({ ...line, text: "Какие?" });
  assert.ok(short.samples.length >= 0.75 * 24000 && !silent(short.samples, 24000), `${short.samples.length} samples`);
});
