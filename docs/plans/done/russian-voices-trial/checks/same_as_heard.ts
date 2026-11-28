// A check, not part of the tool: ESpeech's samples said anew, into an empty cache, are the files the voice cache
// holds from step 2, which the user heard: byte for byte.
//   node same_as_heard.ts
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { markerIn } from "file:///d:/m/web/ai-videos/src/marks.ts";
import { cachePaths } from "file:///d:/m/web/ai-videos/src/setup.ts";
import { enginesIn, speak } from "file:///d:/m/web/ai-videos/src/tts.ts";

const paths = cachePaths("d:/m/web/ai-videos/.cache");
const fresh = mkdtempSync(path.join(os.tmpdir(), "same-as-heard-"));
const engines = enginesIn(paths.models, paths.python, console.log);
const { text } = await markerIn(paths.models)("Это образец моего голоса, чтобы вы могли выбрать тот, который вам нравится.", "ru");
for (const voice of ["ru_espeech_m1", "ru_espeech_f4", "ru_espeech_m3"]) {
  const spoken = await speak(engines(voice), fresh, { text, voice, speed: 1 });
  const heard = path.join(paths.tts, path.basename(spoken.file));
  const same = existsSync(heard) && readFileSync(heard).equals(readFileSync(spoken.file));
  console.log(`${voice}: ${path.basename(spoken.file)} ${existsSync(heard) ? (same ? "the same bytes as the cached one" : "OTHER BYTES than the cached one") : "NOT IN THE CACHE under this key"}`);
}
