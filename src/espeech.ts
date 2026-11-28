// ESpeech-TTS-1 RL-V2 (ESpeech's, on Hugging Face: an F5-TTS model for Russian), the tool's third engine: it
// speaks in the voice of a reader's clip (readers.ts), twelve voices in Russian. It is run as its page's demo
// runs it, by f5-tts in Python (python/espeech.py), which the tool starts once for a command and asks line by
// line (python.ts): each word with no stress mark is marked by RUAccent, the writer's marks and the tool's
// kept, and the line is said in 48 steps. The noise is seeded from the line, so a line is the same in every
// run on a machine. Two things are the tool's own, for a line of a word or two, which f5-tts gives too little
// time: it has 0.8 s at least, and one that comes out silent is said again, by another draw of the noise.
// A video with none of its voices starts no Python.
import { createHash } from "node:crypto";
import path from "node:path";
import { lacking, pinnedDir, type Pinned } from "./pinned.ts";
import { PROGRAMS, Worker, pinnedVersion, pythonLacks } from "./python.ts";
import { READERS, READERS_DIR, readerGender, readersKey, type Reader } from "./readers.ts";
import { RUACCENT, RUACCENT_REVISION } from "./stress-ru.ts";
import type { TtsAudio, TtsProvider, TtsRequest, Voice } from "./tts.ts";

/** The model, on Hugging Face, at the revision fetched, and its vocoder, Vocos, at its own. */
export const ESPEECH = "ESpeech/ESpeech-TTS-1_RL-V2";
export const ESPEECH_REVISION = "f582b6e5897fe8a5835059405a8439d13bdf7684";
const VOCOS = "charactr/vocos-mel-24khz";
const VOCOS_REVISION = "0feb3fdd929bcd6649e0e7c5a688cf7dd012ef21";

const huggingFace = (name: string, revision: string) => (file: string) => `https://huggingface.co/${name}/resolve/${revision}/${file}`;

/** The model: its weights and the letters it reads. Its README says its licence. */
const MODEL: Pinned = {
  what: "the voice model",
  name: ESPEECH,
  url: huggingFace(ESPEECH, ESPEECH_REVISION),
  files: {
    "espeech_tts_rlv2.pt": { size: 2697096939, sha256: "2422df03cd4e939411edae06ab063b89340f70a6dee8cdeab812c4add1bdaa6c" },
    "vocab.txt": { size: 13800, sha256: "2a05f992e00af9b0bd3800a8d23e78d520dbd705284ed2eedb5f4bd29398fa3c" },
    "README.md": { size: 9808, sha256: "0c8d1735cb1afa7558bdd7c90cfc78c840b36e31bb6b7044607a396cd622e12d" },
  },
};

/** Vocos, which makes the model's sound a wave. */
const VOCODER: Pinned = {
  what: "the vocoder of ESpeech's voices",
  name: VOCOS,
  url: huggingFace(VOCOS, VOCOS_REVISION),
  files: {
    "config.yaml": { size: 461, sha256: "da9033922f969a47f0c160010226919e59f27761fd5066f3828d46de6650b0fc" },
    "pytorch_model.bin": { size: 54365991, sha256: "97ec976ad1fd67a33ab2682d29c0ac7df85234fae875aefcc5fb215681a91b2a" },
    "README.md": { size: 1830, sha256: "5858497d76d58914b29958a0f448e7b4fd3bb54940100baaa7520d4a56d8b3df" },
  },
};

/**
 * What RUAccent's own program reads to mark every word, beside the homographs the tool reads itself
 * (stress-ru.ts), in the same folder: its dictionary of each word's stress, the networks for a word the
 * dictionary lacks, for the words that have no stress, and for a ё written as е, and the files its Python
 * reads of the homographs' network.
 */
const ACCENTS: Pinned = {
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

/** Its files, which setup fetches: the model's, its vocoder's, and RUAccent's for every word. */
export const ESPEECH_FILES: Pinned[] = [MODEL, VOCODER, ACCENTS];

/** Its voices as the tool names them, `ru_espeech_<reader>` (ru_espeech_m1 … ru_espeech_f6), read without the model. */
export const ESPEECH_VOICES: Voice[] = READERS.map((reader) => ({ name: `ru_espeech_${reader}`, language: "ru", gender: readerGender(reader) }));

/** The reader a voice of its is, or none when it is no voice of ESpeech's. */
const readerOf = (name: string): Reader | undefined => READERS.find((reader) => name === `ru_espeech_${reader}`);

export const isEspeechVoice = (name: string): boolean => readerOf(name) !== undefined;

/**
 * One line for each piece of it that is not on this disk, naming it and where it should be: its files in the
 * models' folder, and Python's packages in theirs. None when it can speak.
 */
export function espeechLacks(modelDir: string, pythonDir: string): string[] {
  const python = pythonLacks(pythonDir);
  return [...ESPEECH_FILES.flatMap((pinned) => lacking(modelDir, pinned)), ...(python ? [python] : [])];
}

/** Denoising steps: what the demo's slider begins at. */
const STEPS = 48;
/**
 * The seconds a line is given at least. f5-tts gives a line the time of its letters at the clip's pace, so
 * «Какие?» has 0.4 s: of 72 such lines tried, 13 came out silent; with 0.8 s at least, 2, and more of them
 * were heard right (docs/plans/russian-voices.md).
 */
const LEAST = 0.8;
/** How many draws of the noise a line is given: the next when one comes out silent. */
const DRAWS = 5;

/** The seed of a draw of a line's noise: its voice, speed and text, and which draw it is. */
const seedOf = (req: TtsRequest, draw: number) => createHash("sha256").update(JSON.stringify([req.voice, req.speed, req.text, draw])).digest().readUInt32LE(0);

/** Whether a wave says nothing: under 30 ms of it are louder than a hiss. What the model makes of a line it fails is so. */
export function silent(samples: Float32Array, sampleRate: number): boolean {
  let loud = 0;
  for (const sample of samples) if (Math.abs(sample) >= 0.02) loud++;
  return loud < 0.03 * sampleRate;
}

/** What its program says when its models are loaded, and of a line. */
type Ready = { ready: true; device: string };
type Said = { rate: number; samples: string; said: string };

/**
 * ESpeech-TTS-1 RL-V2 through f5-tts, in Python, on the GPU when torch finds one. Its files are read from
 * `modelDir` alone and its packages from `pythonDir`; setup fetches both. Its program is started when a line
 * first asks for it.
 */
export class EspeechProvider implements TtsProvider {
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
  constructor(modelDir: string, pythonDir: string, log: (msg: string) => void = () => {}, program?: () => Worker<Ready>) {
    this.#models = modelDir;
    this.#python = pythonDir;
    this.#log = log;
    this.#program = program;
  }

  /** The model, what runs it and marks its words, each at its version, and the readers' clips: a line is said anew when one changes. */
  get id(): string {
    if (this.#id) return this.#id;
    const packages = ["f5-tts", "torch", "ruaccent"].map((name) => `${name}-${pinnedVersion(name)}`).join("-");
    return (this.#id = `espeech-tts-1-rlv2-${ESPEECH_REVISION.slice(0, 7)}-${packages}-${RUACCENT_REVISION.slice(0, 7)}-${STEPS}-steps-${LEAST}s-least-seeded-readers-${readersKey().slice(0, 12)}`);
  }

  #load(): Worker<Ready> {
    if (this.#worker) return this.#worker;
    if (this.#program) return (this.#worker = this.#program());
    const lacks = espeechLacks(this.#models, this.#python);
    if (lacks.length) throw new Error(`ESpeech's voices are not complete on this disk:\n${lacks.map((line) => `  - ${line}`).join("\n")}\nRun "npm run video -- setup" once, with the network on.`);
    const dir = (pinned: Pinned) => pinnedDir(this.#models, pinned);
    return (this.#worker = new Worker<Ready>(this.#python, path.join(PROGRAMS, "espeech.py"), ["--model", dir(MODEL), "--vocoder", dir(VOCODER), "--accents", dir(ACCENTS), "--voices", READERS_DIR, "--steps", String(STEPS), "--least", String(LEAST)]));
  }

  /** Its program started and its models loaded: where it runs, `cuda` or `cpu`. */
  device(): Promise<string> {
    return (this.#device ??= (async () => {
      const worker = this.#load();
      const began = Date.now();
      this.#log("  ESpeech's voices: Python is starting, and loads the model");
      const { device } = await worker.ready();
      this.#log(`  ESpeech's voices: ready in ${Math.round((Date.now() - began) / 1000)}s, on ${device === "cpu" ? "the CPU, as torch found no GPU it can use: a line will take long" : device}`);
      return device;
    })());
  }

  async synth(req: TtsRequest): Promise<TtsAudio> {
    const reader = readerOf(req.voice);
    if (!reader) throw new Error(`Unknown voice "${req.voice}". Run "npm run video -- voices" to list them.`);
    await this.device();
    for (let draw = 0; draw < DRAWS; draw++) {
      const { rate, samples } = await this.#load().ask<Said>({ voice: reader, text: req.text, speed: req.speed, seed: seedOf(req, draw) });
      const bytes = Buffer.from(samples, "base64");
      const wave = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length - (bytes.length % 4)));
      if (!silent(wave, rate)) return { samples: wave, sampleRate: rate };
    }
    throw new Error(`ESpeech made no sound of "${req.text}" in ${req.voice}, in ${DRAWS} draws of its noise: say it in other words, or give its speaker another voice`);
  }

  async voices(): Promise<string[]> {
    await this.device();
    return ESPEECH_VOICES.map((voice) => voice.name);
  }
}
