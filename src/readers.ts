// The readers (AGENTS.md, "The voices"): twelve volunteers of LibriVox, whose recordings are in the public
// domain. A voice model that clones a voice speaks in a reader's: it is given one sentence the reader says,
// about seven seconds, and the sentence's text. The clips are in the repo, voices/ru/<name>.wav (24 kHz, mono,
// 16 bits), and readers.json beside them has each one's text, every word of it with its stress mark, and where
// it is from: the reader, the book, the recording on archive.org and the seconds of it.
//
// Two models speak in their voices, ESpeech (espeech.ts) and the Qwen3-TTS stress fine-tune (qwen.ts), each
// run by its authors' own program, in Python (python.ts). What the two share is here: a model's voices, what
// it needs on the disk, and the engine that starts its program once for a command and asks it line by line.
// A line's noise is seeded from the line, so a line is the same in every run on a machine; one that comes
// out silent is said again, by another draw. A video with none of their voices starts no Python.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { lacking, pinnedDir, type Pinned } from "./pinned.ts";
import { PROGRAMS, Worker, pythonLacks } from "./python.ts";
import { RUACCENT, RUACCENT_REVISION } from "./stress-ru.ts";
import type { TtsAudio, TtsProvider, TtsRequest, Voice } from "./tts.ts";

/** The folder of the clips and their texts. */
export const READERS_DIR = path.resolve(import.meta.dirname, "..", "voices", "ru");

/** The readers, as a voice names one: six low voices and six high, each from the lowest. A name is never given to another. */
export const READERS = ["m1", "m2", "m3", "m4", "m5", "m6", "f1", "f2", "f3", "f4", "f5", "f6"] as const;
export type Reader = (typeof READERS)[number];

/** A low voice is listed as a man's, a high one as a woman's. */
export const readerGender = (reader: Reader): "Female" | "Male" => (reader.startsWith("f") ? "Female" : "Male");

/** What readers.json has of a reader. */
export interface ReaderClip {
  reader: string;
  book: string;
  source: string;
  file: string;
  from: number;
  to: number;
  pitch: number;
  text: string;
}

/** The readers' texts and sources, by name. */
export const readerClips = (dir = READERS_DIR): Record<string, ReaderClip> => JSON.parse(readFileSync(path.join(dir, "readers.json"), "utf8")) as Record<string, ReaderClip>;

/** The clips and their texts as one hash: a line said in a reader's voice is of that clip and that text. */
export function readersKey(dir = READERS_DIR): string {
  const clips = readerClips(dir);
  const hash = createHash("sha256");
  for (const reader of READERS) hash.update(reader).update(clips[reader]?.text ?? "").update(readFileSync(path.join(dir, `${reader}.wav`)));
  return hash.digest("hex");
}

/** Where a file of a repository on Hugging Face is fetched from, at a revision. */
export const huggingFace = (name: string, revision: string) => (file: string) => `https://huggingface.co/${name}/resolve/${revision}/${file}`;

/**
 * What RUAccent's own program reads to mark every word, as both models are given a line: beside the
 * homographs the tool reads itself (stress-ru.ts), in the same folder. Its dictionary of each word's stress,
 * the networks for a word the dictionary lacks, for the words that have no stress, and for a ё written as е,
 * and the files its Python reads of the homographs' network.
 */
export const ACCENTS: Pinned = {
  what: "RUAccent's dictionary and its other models",
  name: RUACCENT,
  url: huggingFace(RUACCENT, RUACCENT_REVISION),
  files: {
    "dictionary/accents.json.gz": { size: 20954156, sha256: "aa460ebba90de00fbbf3d41d121961f605b98667e45efb7920f127473b15515e" },
    "dictionary/yo_homographs.json.gz": { size: 5747, sha256: "c4ee777bbbab87f9eac838f370ad92974e079d02b21903e480c54b5f0c8c60d1" },
    "dictionary/yo_words.json.gz": { size: 548914, sha256: "a19fa89a964a0691d9fe4ee384783e3934904891843d8f59a1c480d67947a82a" },
    "nn/nn_accent/config.json": { size: 841, sha256: "e377f159a8fc8673e211f100d4a237d5fe3dceb3b6789a5a738bf50bda23be49" },
    "nn/nn_accent/model.onnx": { size: 803402, sha256: "4e393144e45626f6f1062a0784ef06f921b97321a8e7b87ac2a09a892286500a" },
    "nn/nn_accent/ort_config.json": { size: 727, sha256: "31dd1c06997b2c5097b558829e46b4e91a5ef8e5c6bea07dfc67e48b3bbc8775" },
    "nn/nn_accent/special_tokens_map.json": { size: 99, sha256: "2acac3fb89054158ccbeff3c52744ca93979f738002709c0aea001597213024b" },
    "nn/nn_accent/tokenizer_config.json": { size: 257, sha256: "efea18a18af2809330eb0f431ab86979304d2559571e887de7b6359e3f18f0d8" },
    "nn/nn_accent/vocab.txt": { size: 140, sha256: "242882b2f27800e49a6babf46867dabf6dc9b6535b600776a68815fe4d4f4382" },
    "nn/nn_omograph/turbo3.1/added_tokens.json": { size: 279418, sha256: "071c01df9ba59b64b9d0d9af0eaac5412a5fc558d540a214ada4ee7531d38096" },
    "nn/nn_omograph/turbo3.1/config.json": { size: 723, sha256: "fa47e006d2a15a164d36e0303b5f8344a795f2108a3e55724133a87710216136" },
    "nn/nn_omograph/turbo3.1/merges.txt": { size: 1213606, sha256: "120c75258d87ba748b2025f517819fd0e0386e8d31cc6b29a21f900d395dd825" },
    "nn/nn_omograph/turbo3.1/special_tokens_map.json": { size: 280, sha256: "06e405a36dfe4b9604f484f6a1e619af1a7f7d09e34a8555eb0b77b66318067f" },
    "nn/nn_omograph/turbo3.1/vocab.json": { size: 1555282, sha256: "ba028ba89c029a473ac369716b4d52bb252a38004fc5dd085d18f4ada4a760b3" },
    "nn/nn_stress_usage_predictor/config.json": { size: 822, sha256: "aa0638edf56254f123e593e96f034c2b5e68303ac207b29f64f0878dc4c22631" },
    "nn/nn_stress_usage_predictor/model.onnx": { size: 116473561, sha256: "3d547500637b4ddfec8880ed6d1405fd50ee9d3f0131ef8a2a69dcf961dbefeb" },
    "nn/nn_stress_usage_predictor/special_tokens_map.json": { size: 125, sha256: "b6d346be366a7d1d48332dbc9fdf3bf8960b5d879522b7799ddba59e76237ee3" },
    "nn/nn_stress_usage_predictor/tokenizer.json": { size: 2413536, sha256: "ce51cde5df60ecb167abec4c90db11360482150628f7a91f3e316df6d6ff6f6f" },
    "nn/nn_stress_usage_predictor/tokenizer_config.json": { size: 368, sha256: "4466c2e475c434d35bce0f4a46f918730155386b50582fa3742b7b7d67897e96" },
    "nn/nn_stress_usage_predictor/vocab.txt": { size: 1080667, sha256: "f056a69b097422652053bf87565c35543e5d81540ca4b7dddd28de4157a969e0" },
    "nn/nn_yo_homograph_resolver/config.json": { size: 625, sha256: "adf7fd2c67be1498071f447ec4a23dbe84904c49f95d1d3e6c7d9df269b9a2e9" },
    "nn/nn_yo_homograph_resolver/model.onnx": { size: 14332169, sha256: "42cc85bf0c4b319dfe3d89fa17b162a92fd5e1c651a657cb3d5f44978d4e70ac" },
    "nn/nn_yo_homograph_resolver/special_tokens_map.json": { size: 125, sha256: "b6d346be366a7d1d48332dbc9fdf3bf8960b5d879522b7799ddba59e76237ee3" },
    "nn/nn_yo_homograph_resolver/tokenizer.json": { size: 126952, sha256: "f2bf174f2fe62ff11c28d56555f9c0cf16b24e162ef53bcf42ff85ebcf6ebfa8" },
    "nn/nn_yo_homograph_resolver/tokenizer_config.json": { size: 401, sha256: "804b8a4b4a02c9d38af8c88706206718759061ff9a102ad8483e9ac00011188c" },
    "nn/nn_yo_homograph_resolver/vocab.txt": { size: 48576, sha256: "9276b81ff34cd9560563a476de6735abf5ed9a3871131644992230dc4e630056" },
  },
};

/** A model that speaks in the readers' voices, by its own program of the tool's Python. */
export interface ReaderModel {
  /** Its voices name it, `ru_<key>_<reader>`, and so does what a command needs of it (setup.ts). */
  key: "espeech" | "qwen";
  /** As a message names it. */
  name: string;
  /** Its files, which setup fetches. */
  files: Pinned[];
  /** Its program, a file of python/, and what that is started with: `dir` gives the folder a pinned thing's files are in. */
  program: string;
  args(dir: (pinned: Pinned) => string): string[];
  /** What a cached line's key names of it: the model, and what runs it and marks its words, each at its version. */
  id(): string;
  /** What its program is asked of a line, beside the reader, the text and the seed. It throws for a line the model cannot say. */
  asks(req: TtsRequest): object;
}

/** A model's voices as the tool names them, `ru_<key>_<reader>` (ru_espeech_m1 … ru_espeech_f6), read without the model. */
export const readerVoices = (model: ReaderModel): Voice[] => READERS.map((reader) => ({ name: `ru_${model.key}_${reader}`, language: "ru", gender: readerGender(reader) }));

/** The reader a voice of a model's is, or none when it is no voice of that model. */
export const readerOf = (model: ReaderModel, voice: string): Reader | undefined => READERS.find((reader) => voice === `ru_${model.key}_${reader}`);

/**
 * One line for each piece of a model that is not on this disk, naming it and where it should be: its files in
 * the models' folder, and Python's packages in theirs. None when it can speak.
 */
export function readerLacks(model: ReaderModel, modelDir: string, pythonDir: string): string[] {
  const python = pythonLacks(pythonDir);
  return [...model.files.flatMap((pinned) => lacking(modelDir, pinned)), ...(python ? [python] : [])];
}

/** How many draws of the noise a line is given: the next when one comes out silent. */
const DRAWS = 5;

/** The seed of a draw of a line's noise: its voice, speed and text, and which draw it is. */
const seedOf = (req: TtsRequest, draw: number) => createHash("sha256").update(JSON.stringify([req.voice, req.speed, req.text, draw])).digest().readUInt32LE(0);

/** Whether a wave says nothing: under 30 ms of it are louder than a hiss. What a model makes of a line it fails is so. */
export function silent(samples: Float32Array, sampleRate: number): boolean {
  let loud = 0;
  for (const sample of samples) if (Math.abs(sample) >= 0.02) loud++;
  return loud < 0.03 * sampleRate;
}

/** What a model's program says when its models are loaded, and of a line. */
type Ready = { ready: true; device: string };
type Said = { rate: number; samples: string; said: string };

/**
 * A model that speaks in the readers' voices, as an engine of the tool's: its program in Python, on the GPU
 * when torch finds one. Its files are read from `modelDir` alone and its packages from `pythonDir`; setup
 * fetches both. The program is started when a line first asks for it.
 */
export class ReaderProvider implements TtsProvider {
  readonly model: ReaderModel;
  readonly #models: string;
  readonly #python: string;
  readonly #log: (msg: string) => void;
  readonly #program: (() => Worker<Ready>) | undefined;
  #worker: Worker<Ready> | undefined;
  #device: Promise<string> | undefined;
  #id: string | undefined;

  /**
   * `log` is told when its program is started, and when it is ready: the wait before its first line.
   * `program` starts another in its place, which talks as it does: a test's.
   */
  constructor(model: ReaderModel, modelDir: string, pythonDir: string, log: (msg: string) => void = () => {}, program?: () => Worker<Ready>) {
    this.model = model;
    this.#models = modelDir;
    this.#python = pythonDir;
    this.#log = log;
    this.#program = program;
  }

  /** The model, what runs it, and the readers' clips: a line is said anew when one changes. */
  get id(): string {
    return (this.#id ??= `${this.model.id()}-seeded-readers-${readersKey().slice(0, 12)}`);
  }

  #load(): Worker<Ready> {
    if (this.#worker) return this.#worker;
    if (this.#program) return (this.#worker = this.#program());
    const { name, program, args } = this.model;
    const lacks = readerLacks(this.model, this.#models, this.#python);
    if (lacks.length) throw new Error(`${name}'s voices are not complete on this disk:\n${lacks.map((line) => `  - ${line}`).join("\n")}\nRun "npm run video -- setup" once, with the network on.`);
    return (this.#worker = new Worker<Ready>(this.#python, path.join(PROGRAMS, program), args((pinned) => pinnedDir(this.#models, pinned))));
  }

  /** Its program started and its models loaded: where it runs, `cuda` or `cpu`. */
  device(): Promise<string> {
    return (this.#device ??= (async () => {
      const worker = this.#load();
      const began = Date.now();
      this.#log(`  ${this.model.name}'s voices: Python is starting, and loads the model`);
      const { device } = await worker.ready();
      this.#log(`  ${this.model.name}'s voices: ready in ${Math.round((Date.now() - began) / 1000)}s, on ${device === "cpu" ? "the CPU, as torch found no GPU it can use: a line will take long" : device}`);
      return device;
    })());
  }

  async synth(req: TtsRequest): Promise<TtsAudio> {
    const { model } = this;
    const reader = readerOf(model, req.voice);
    if (!reader) throw new Error(`Unknown voice "${req.voice}". Run "npm run video -- voices" to list them.`);
    const asks = model.asks(req);
    await this.device();
    for (let draw = 0; draw < DRAWS; draw++) {
      const { rate, samples } = await this.#load().ask<Said>({ voice: reader, text: req.text, ...asks, seed: seedOf(req, draw) });
      const bytes = Buffer.from(samples, "base64");
      const wave = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length - (bytes.length % 4)));
      if (!silent(wave, rate)) return { samples: wave, sampleRate: rate };
    }
    throw new Error(`${model.name} made no sound of "${req.text}" in ${req.voice}, in ${DRAWS} draws of its noise: say it in other words, or give its speaker another voice`);
  }

  async voices(): Promise<string[]> {
    await this.device();
    return readerVoices(this.model).map((voice) => voice.name);
  }

  /** Its program ended, and the GPU's memory given back: a command that ends needs none, one that goes on to another model may. */
  async stop(): Promise<void> {
    const worker = this.#worker;
    this.#worker = undefined;
    this.#device = undefined;
    await worker?.stop();
  }
}
