// A look at very short lines, as short.ts was for ESpeech: what Qwen's program gives for each, by several draws.
// Writes each as a WAV into the folder given, for Whisper to hear, named as short_judge.py reads them.
//   node short_qwen.ts <voices> <texts> <seeds> <out folder>      lists split by |
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Worker } from "file:///d:/m/web/ai-videos/src/python.ts";
import { encodeWav } from "file:///d:/m/web/ai-videos/src/tts.ts";

const root = "d:/m/web/ai-videos";
const models = path.join(root, ".cache/models");
const [voices, texts, seeds, out] = process.argv.slice(2);
mkdirSync(out!, { recursive: true });
type Said = { rate: number; samples: string; said: string };
const names: Record<string, string> = {};
const worker = new Worker(path.join(root, ".cache/python"), path.join(root, "python/qwen.py"), [
  "--model", path.join(models, "siriusfreak/qwen3-tts-12hz-1.7b-ru-stress-cf"), "--accents", path.join(models, "ruaccent/accentuator"), "--voices", path.join(root, "voices/ru"),
]);
for (const [t, text] of texts!.split("|").entries()) {
  for (const voice of voices!.split("|")) {
    const row: string[] = [];
    let said = "";
    for (const seed of seeds!.split("|").map(Number)) {
      const began = Date.now();
      const answer = await worker.ask<Said>({ voice, text, seed });
      said = answer.said;
      const bytes = Buffer.from(answer.samples, "base64");
      const wave = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
      let peak = 0;
      let loud = 0;
      for (const s of wave) {
        peak = Math.max(peak, Math.abs(s));
        if (Math.abs(s) >= 0.02) loud++;
      }
      const name = `least0-${voice}-t${t}-s${seed}`;
      names[name] = text;
      writeFileSync(path.join(out!, `${name}.wav`), encodeWav(wave, answer.rate));
      row.push(`${(wave.length / answer.rate).toFixed(2)}s in ${((Date.now() - began) / 1000).toFixed(1)}s ${peak < 0.02 ? "SILENT" : `loud ${(loud / answer.rate).toFixed(2)}s`}`);
    }
    console.log(`${voice} ${JSON.stringify(text)} as ${JSON.stringify(said)}: ${row.join(" | ")}`);
  }
}
await worker.stop();
writeFileSync(path.join(out!, "texts.json"), JSON.stringify(names, null, 1));
