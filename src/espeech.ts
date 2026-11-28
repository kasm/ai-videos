// ESpeech-TTS-1 RL-V2 (ESpeech's, on Hugging Face: an F5-TTS model for Russian), the tool's third engine: it
// speaks in the voice of a reader's clip (readers.ts), twelve voices in Russian. It is run as its page's demo
// runs it, by f5-tts in Python (python/espeech.py), which the tool starts once for a command and asks line by
// line (python.ts): each word with no stress mark is marked by RUAccent, the writer's marks and the tool's
// kept, and the line is said in 48 steps. One thing is the tool's own, for a line of a word or two, which
// f5-tts gives too little time: it has 0.8 s at least.
import { type Pinned } from "./pinned.ts";
import { pinnedVersion } from "./python.ts";
import { ACCENTS, READERS_DIR, huggingFace, type ReaderModel } from "./readers.ts";
import { RUACCENT_REVISION } from "./stress-ru.ts";

/** The model, on Hugging Face, at the revision fetched, and its vocoder, Vocos, at its own. */
export const ESPEECH = "ESpeech/ESpeech-TTS-1_RL-V2";
const ESPEECH_REVISION = "f582b6e5897fe8a5835059405a8439d13bdf7684";
const VOCOS = "charactr/vocos-mel-24khz";
const VOCOS_REVISION = "0feb3fdd929bcd6649e0e7c5a688cf7dd012ef21";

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

/** Denoising steps: what the demo's slider begins at. */
const STEPS = 48;
/**
 * The seconds a line is given at least. f5-tts gives a line the time of its letters at the clip's pace, so
 * «Какие?» has 0.4 s: of 72 such lines tried, 13 came out silent; with 0.8 s at least, 2, and more of them
 * were heard right (docs/plans/done/russian-voices.md).
 */
const LEAST = 0.8;

/** ESpeech, as a model of the readers' voices: `ru_espeech_m1` … `ru_espeech_f6`. */
export const ESPEECH_MODEL: ReaderModel = {
  key: "espeech",
  name: "ESpeech",
  // The model's files, its vocoder's, and RUAccent's for every word.
  files: [MODEL, VOCODER, ACCENTS],
  program: "espeech.py",
  args: (dir) => ["--model", dir(MODEL), "--vocoder", dir(VOCODER), "--accents", dir(ACCENTS), "--voices", READERS_DIR, "--steps", String(STEPS), "--least", String(LEAST)],
  id: () => `espeech-tts-1-rlv2-${ESPEECH_REVISION.slice(0, 7)}-${["f5-tts", "torch", "ruaccent"].map((name) => `${name}-${pinnedVersion(name)}`).join("-")}-${RUACCENT_REVISION.slice(0, 7)}-${STEPS}-steps-${LEAST}s-least`,
  // Its pace is the reader's, times the video's speed.
  asks: (req) => ({ speed: req.speed }),
};
