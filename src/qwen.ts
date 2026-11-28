// The Qwen3-TTS stress fine-tune (siriusfreak's, on Hugging Face: Qwen3-TTS 1.7B Base, taught to follow a
// stress mark), the tool's fourth engine: it speaks in the voice of a reader's clip (readers.ts), twelve voices
// in Russian. It is run as its page runs it, by qwen-tts in Python (python/qwen.py), which the tool starts once
// for a command and asks line by line (python.ts): each word with no stress mark is marked by RUAccent, the
// writer's marks and the tool's kept, and the model follows them. It has one pace, the reader's: no speed.
import { type Pinned } from "./pinned.ts";
import { pinnedVersion } from "./python.ts";
import { ACCENTS, READERS_DIR, huggingFace, type ReaderModel } from "./readers.ts";
import { RUACCENT_REVISION } from "./stress-ru.ts";

/** The model, on Hugging Face, at the revision fetched. */
export const QWEN = "siriusfreak/qwen3-tts-12hz-1.7b-ru-stress-cf";
const QWEN_REVISION = "c16b3af3db3095120efc1ebb73f6522442bcb3b1";

/**
 * The model: its weights, the pieces its text is read in, and in speech_tokenizer/ what makes its sound a
 * wave. Its README says its licence, and what its page warns of.
 */
const MODEL: Pinned = {
  what: "the voice model",
  name: QWEN,
  url: huggingFace(QWEN, QWEN_REVISION),
  files: {
    "config.json": { size: 4494, sha256: "b4f01752d15a488abde3e1ab44723ae4f4b9e68a4037257b098b3737893cc1f9" },
    "generation_config.json": { size: 245, sha256: "f1b90b4513f3b34c62851049e2492d7b4c5940daf1276f89c82b8ef04127f3aa" },
    "merges.txt": { size: 1671839, sha256: "599bab54075088774b1733fde865d5bd747cbcc7a547c5bc12610e874e26f5e3" },
    "model.safetensors": { size: 3857413776, sha256: "3bd0eb6fe97120d8039a138032f72d238f366f57392a6f99a849103c3839f51b" },
    "preprocessor_config.json": { size: 127, sha256: "efdde1022ea9d76928bf7a9cd53139138f5ba2e466e837f08f6105ab1af1c119" },
    "tokenizer_config.json": { size: 7344, sha256: "dc3c31c3bdaedd5016382bb3cbe07323026775ad51f5a4fb564505992ae4a670" },
    "vocab.json": { size: 2776833, sha256: "ca10d7e9fb3ed18575dd1e277a2579c16d108e32f27439684afa0e10b1440910" },
    "speech_tokenizer/config.json": { size: 2336, sha256: "ee65bb901c876664ab8707c487157aa1a6ee57c65969b28fb5ec9dc211e68167" },
    "speech_tokenizer/configuration.json": { size: 76, sha256: "6bc26d64eb5024b4d1dab5a52371958b429256d6c9d59787f1f5294a54e0cebd" },
    "speech_tokenizer/model.safetensors": { size: 682293092, sha256: "836b7b357f5ea43e889936a3709af68dfe3751881acefe4ecf0dbd30ba571258" },
    "speech_tokenizer/preprocessor_config.json": { size: 234, sha256: "fcb3805e597e786d4067706e602f6688524640f8d3396790e2e09b5942fcbdfb" },
    "README.md": { size: 9495, sha256: "a8a2b2dedcece8ddef4d229149854ed6d42bd27457edf2aa6a4dfa462a8e3ea4" },
  },
};

/** The fine-tune, as a model of the readers' voices: `ru_qwen_m1` … `ru_qwen_f6`. */
export const QWEN_MODEL: ReaderModel = {
  key: "qwen",
  name: "Qwen",
  // The model's files, and RUAccent's for every word.
  files: [MODEL, ACCENTS],
  program: "qwen.py",
  args: (dir) => ["--model", dir(MODEL), "--accents", dir(ACCENTS), "--voices", READERS_DIR],
  id: () => `qwen3-tts-1.7b-ru-stress-${QWEN_REVISION.slice(0, 7)}-bf16-${["qwen-tts", "torch", "transformers", "ruaccent"].map((name) => `${name}-${pinnedVersion(name)}`).join("-")}-${RUACCENT_REVISION.slice(0, 7)}`,
  // qwen-tts has no setting for a line's speed: a line is said at the reader's pace, or not at all.
  asks: (req) => {
    if (req.speed !== 1) throw new Error(`Qwen's voices have one pace, the reader's, and ${req.voice} is asked for a speed of ${req.speed}: set the video's speed to 1, or give its speaker another voice`);
    return {};
  },
};
