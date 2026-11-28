// The readers (readers.ts) and the two models that speak in their voices, ESpeech (espeech.ts) and the Qwen3-TTS
// stress fine-tune (qwen.ts), with no model: their voices, the clips in the repo, and what each says when it
// cannot speak. With what `setup` fetches on this disk, each says a line, the same in every run, one model
// after the other; with none, those tests are passed over. What they say is heard: npm run video -- voices.
import assert from "node:assert/strict";
import { readFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { ESPEECH, ESPEECH_MODEL } from "./espeech.ts";
import { promptVoices } from "./prompt.ts";
import { PROGRAMS, Worker, pythonIn, pythonLacks } from "./python.ts";
import { QWEN, QWEN_MODEL } from "./qwen.ts";
import { READERS, READERS_DIR, ReaderProvider, readerClips, readerLacks, readerOf, readerVoices, readersKey, silent } from "./readers.ts";
import { run } from "./render.ts";
import { cachePaths, cacheRoot } from "./setup.ts";
import { STRESS, lineWords } from "./stress.ts";
import { SupertonicProvider } from "./supertonic.ts";
import { READER_MODELS, enginesIn, offeredVoices, readerModelOf, spokenIn, toolVoices } from "./tts.ts";

const scratch = await mkdtemp(path.join(os.tmpdir(), "ai-videos-readers-"));
after(() => rm(scratch, { recursive: true, force: true }));
const models = path.join(scratch, "models");
const python = path.join(scratch, "python");

test("each model has twelve voices, the readers', in Russian, and they join the table", async () => {
  assert.deepEqual(READER_MODELS, [ESPEECH_MODEL, QWEN_MODEL]);
  const voices = await toolVoices();
  for (const model of READER_MODELS) {
    const { key } = model;
    const its = readerVoices(model);
    assert.equal(its.length, 12);
    assert.deepEqual(its[0], { name: `ru_${key}_m1`, language: "ru", gender: "Male" });
    assert.deepEqual(its.at(-1), { name: `ru_${key}_f6`, language: "ru", gender: "Female" });
    for (const voice of its) {
      assert.equal(spokenIn(voices.find((one) => one.name === voice.name)!), "ru");
      assert.equal(readerModelOf(voice.name), model);
    }
    assert.deepEqual([readerOf(model, `ru_${key}_m6`), readerOf(model, `ru_${key}_f1`)], ["m6", "f1"]);
    for (const not of [`ru_${key}_m7`, `ru_${key}`, `uk_${key}_m1`, "ru_m1", `${key}_m1`, `RU_${key.toUpperCase()}_M1`, "m1"]) assert.equal(readerOf(model, not), undefined, not);
  }
  // One reader, two voices: each model's own.
  assert.equal(readerOf(ESPEECH_MODEL, "ru_qwen_m1"), undefined);
  assert.equal(readerOf(QWEN_MODEL, "ru_espeech_m1"), undefined);
  assert.equal(readerModelOf("ru_m1"), undefined);

  const engines = enginesIn(models, python);
  const [espeech, qwen] = [engines("ru_espeech_f3"), engines("ru_qwen_f3")];
  assert.ok(espeech instanceof ReaderProvider && espeech.model === ESPEECH_MODEL);
  assert.ok(qwen instanceof ReaderProvider && qwen.model === QWEN_MODEL);
  assert.equal(engines("ru_espeech_m1"), espeech);
  assert.equal(engines("ru_qwen_m1"), qwen);
  assert.ok(engines("ru_m1") instanceof SupertonicProvider);
});

test("a new video is not offered them: a story's prompt has the voices that need no Python", async () => {
  const offered = await offeredVoices();
  assert.equal(offered.length, 48);
  assert.ok(!offered.some((voice) => readerModelOf(voice.name)));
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
  const espeech = new ReaderProvider(ESPEECH_MODEL, models, python).id;
  const qwen = new ReaderProvider(QWEN_MODEL, models, python).id;
  assert.match(espeech, /^espeech-tts-1-rlv2-f582b6e-f5-tts-1\.2\.0-torch-[\d.]+\+cu\d+-ruaccent-1\.6\.0-b78ae5e-48-steps-0\.8s-least-seeded-readers-[0-9a-f]{12}$/);
  assert.match(qwen, /^qwen3-tts-1\.7b-ru-stress-c16b3af-bf16-qwen-tts-0\.1\.1-torch-[\d.]+\+cu\d+-transformers-4\.57\.3-ruaccent-1\.6\.0-b78ae5e-seeded-readers-[0-9a-f]{12}$/);
  for (const id of [espeech, qwen]) assert.ok(id.endsWith(readersKey().slice(0, 12)));
});

test("with its files or Python's packages missing a model says which, rather than fetch them, and it refuses a voice it lacks first", async () => {
  const accents = `RUAccent's dictionary and its other models (ruaccent/accentuator): none of its 26 files in ${path.join(models, "ruaccent", "accentuator")}`;
  const packages = `Python's packages for the Russian voices that are a reader's: none in ${python}`;
  const lacks = {
    espeech: [
      `the voice model (${ESPEECH}): none of its 3 files in ${path.join(models, "ESpeech", "ESpeech-TTS-1_RL-V2")}`,
      `the vocoder of ESpeech's voices (charactr/vocos-mel-24khz): none of its 3 files in ${path.join(models, "charactr", "vocos-mel-24khz")}`,
      accents,
      packages,
    ],
    qwen: [`the voice model (${QWEN}): none of its 12 files in ${path.join(models, "siriusfreak", "qwen3-tts-12hz-1.7b-ru-stress-cf")}`, accents, packages],
  };
  assert.deepEqual(ESPEECH_MODEL.files.map((pinned) => Object.keys(pinned.files).length), [3, 3, 26]);
  assert.deepEqual(QWEN_MODEL.files.map((pinned) => Object.keys(pinned.files).length), [12, 26]);
  // RUAccent's files are one folder's, read by both.
  assert.equal(ESPEECH_MODEL.files[2], QWEN_MODEL.files[1]);
  for (const model of READER_MODELS) {
    const its = lacks[model.key];
    assert.deepEqual(readerLacks(model, models, python), its);
    const provider = new ReaderProvider(model, models, python);
    await assert.rejects(provider.synth({ text: "Привет.", voice: `ru_${model.key}_m9`, speed: 1 }), new RegExp(`Unknown voice "ru_${model.key}_m9"`));
    await assert.rejects(
      provider.synth({ text: "Привет.", voice: `ru_${model.key}_m1`, speed: 1 }),
      (err: Error) => err.message.startsWith(`${model.name}'s voices are not complete on this disk:\n  - ${its[0]}\n`) && err.message.includes(`\n  - ${packages}\n`) && /Run "npm run video -- setup"/.test(err.message),
    );
  }
});

/**
 * A program that talks as a model's does: silent for a line's first two draws, a tenth of a second longer by each
 * draw it is asked; «Никогда.» it never says. A draw asked twice for one line is its mistake. A line it says has as
 * many samples more as the speed it was asked with, times a hundred: none when it was asked with no speed.
 */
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
    say({ rate: 24000, samples: wave(2400 * draws + 100 * (speed ?? 0), draws > 2 && text !== "Никогда." ? 0.3 : 0.001), said: voice });
  }
}
`,
);

test("a line that comes out silent is said again, by another draw of its noise, and one that stays silent is refused", async () => {
  const tone = Float32Array.from({ length: 2400 }, (_, i) => 0.3 * Math.sin(i / 8));
  assert.ok(!silent(tone, 24000));
  assert.ok(silent(new Float32Array(24000), 24000));
  assert.ok(silent(new Float32Array(0), 24000));
  // A hiss is no speech, and neither is a click of 20 ms in a second of nothing.
  assert.ok(silent(Float32Array.from({ length: 24000 }, (_, i) => 0.01 * Math.sin(i)), 24000));
  assert.ok(silent(Float32Array.from({ length: 24000 }, (_, i) => (i < 480 ? 0.5 : 0)), 24000));

  for (const model of READER_MODELS) {
    const said: string[] = [];
    const voice = `ru_${model.key}_f2`;
    const provider = new ReaderProvider(model, scratch, scratch, (msg) => said.push(msg), () => new Worker(scratch, program, [], process.execPath, []));
    const { samples, sampleRate } = await provider.synth({ text: "Какие?", voice, speed: 1 });
    // ESpeech is asked for the video's speed, and Qwen, which has one pace, for none.
    assert.deepEqual([samples.length, sampleRate], [2400 * 3 + (model === ESPEECH_MODEL ? 100 : 0), 24000]);
    await assert.rejects(provider.synth({ text: "Никогда.", voice, speed: 1 }), new RegExp(`^Error: ${model.name} made no sound of "Никогда\\." in ${voice}, in 5 draws of its noise: say it in other words, or give its speaker another voice$`));
    // It says when its program starts, and when it is ready: once.
    assert.equal(said.length, 2);
    assert.match(said.join("\n"), new RegExp(`^ {2}${model.name}'s voices: Python is starting, and loads the model\\n {2}${model.name}'s voices: ready in \\d+s, on test$`));
    // Stopped, it starts again for the next line, and says so again.
    await provider.stop();
    await provider.synth({ text: "Почему?", voice, speed: 1 });
    assert.equal(said.length, 4);
    await provider.stop();
  }
});

test("ESpeech says a line at the video's speed, and Qwen, which has one pace, refuses another than its own", async () => {
  const started: string[] = [];
  const fake = (model: (typeof READER_MODELS)[number]) => new ReaderProvider(model, scratch, scratch, (msg) => started.push(msg), () => new Worker(scratch, program, [], process.execPath, []));
  const espeech = fake(ESPEECH_MODEL);
  after(() => espeech.stop());
  assert.equal((await espeech.synth({ text: "Быстрее!", voice: "ru_espeech_m1", speed: 1.5 })).samples.length, 2400 * 3 + 150);
  // Refused before its program is started: nothing waits for a model that will not say the line.
  started.length = 0;
  await assert.rejects(
    fake(QWEN_MODEL).synth({ text: "Быстрее!", voice: "ru_qwen_m1", speed: 1.5 }),
    /^Error: Qwen's voices have one pace, the reader's, and ru_qwen_m1 is asked for a speed of 1\.5: set the video's speed to 1, or give its speaker another voice$/,
  );
  assert.deepEqual(started, []);
});

// What `setup` makes and fetches (AGENTS.md, "Offline"), when it is on this disk: passed over when it is not.
const paths = cachePaths(cacheRoot(path.resolve(import.meta.dirname, "..")));
const noPython = pythonLacks(paths.python);

test("Qwen is given a line's marks as it was trained: the tool's own, none on a word of one vowel or with ё, nor on «-нибудь»", { skip: noPython ?? false }, async () => {
  // Each as RUAccent marks it, a + before the stressed vowel: «-ниб+удь» and «-л+ибо» are its mistakes.
  const lines = [
    "Стар+инный з+амок сто+ит на гор+е.",
    "Сл+ушай, дав+ай как-ниб+удь встр+етимся!",
    "Когд+а-ниб+удь чт+о-л+ибо, а ког+о-нибудь не н+адо.",
    "Серёга?! Т+ы?! +Он ещ+ё не приш+ёл, и чт+о?",
  ];
  // Its program's own function, with no model: only what the program says to the tool is on its stdout.
  const code = "import json, sys; sys.path.append(sys.argv[1]); import qwen, reader_voice; reader_voice.answer({'said': [qwen.marked(line) for line in json.loads(sys.argv[2])]})";
  const { code: exit, stdout, stderr } = await run(pythonIn(paths.python).exe, ["-I", "-B", "-X", "utf8", "-c", code, PROGRAMS, JSON.stringify(lines)]);
  assert.equal(exit, 0, stderr);
  assert.deepEqual((JSON.parse(stdout) as { said: string[] }).said, [
    "Стари́нный за́мок стои́т на горе́.",
    "Слу́шай, дава́й как-нибудь встре́тимся!",
    "Когда́-нибудь что-либо, а кого́-нибудь не на́до.",
    "Серёга?! Ты?! Он ещё не пришёл, и что?",
  ]);
});

for (const model of READER_MODELS) {
  const fetched = readerLacks(model, paths.models, paths.python).length === 0;
  test(`${model.name} says a line in a reader's voice, the same in every run, and a line of one word too`, { skip: fetched ? false : `${model.name} is not set up on this disk (npm run video -- setup)` }, async () => {
    const line = { text: "Стари́нный замок стоит на горе.", voice: `ru_${model.key}_m3`, speed: 1 };
    // Each run its own program, as each command has, and one program at a time: a GPU may not hold two of a model.
    const one = new ReaderProvider(model, paths.models, paths.python);
    const first = await one.synth(line).finally(() => one.stop());
    const run = new ReaderProvider(model, paths.models, paths.python);
    try {
      const again = await run.synth(line);
      assert.equal(first.sampleRate, 24000);
      // Five words: a second at least, and not half a minute.
      assert.ok(first.samples.length > 24000 && first.samples.length < 24000 * 30, `${first.samples.length} samples`);
      assert.ok(!silent(first.samples, 24000));
      assert.deepEqual(Buffer.from(again.samples.buffer), Buffer.from(first.samples.buffer));
      // A word that f5-tts would give 0.4 s has ESpeech's 0.8 s; either model's is heard.
      const short = await run.synth({ ...line, text: "Какие?" });
      assert.ok(short.samples.length >= (model === ESPEECH_MODEL ? 0.75 : 0.3) * 24000 && !silent(short.samples, 24000), `${short.samples.length} samples`);
    } finally {
      await run.stop();
    }
  });
}
