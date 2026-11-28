// The readers (AGENTS.md, "The voices"): twelve volunteers of LibriVox, whose recordings are in the public
// domain. A voice model that clones a voice (espeech.ts) speaks in a reader's: it is given one sentence the
// reader says, about seven seconds, and the sentence's text. The clips are in the repo, voices/ru/<name>.wav
// (24 kHz, mono, 16 bits), and readers.json beside them has each one's text, every word of it with its stress
// mark, and where it is from: the reader, the book, the recording on archive.org and the seconds of it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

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
