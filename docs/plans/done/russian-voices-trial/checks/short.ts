// A look at very short lines: what ESpeech's program gives for each, by several draws of the noise, with a least
// time for a short line (0: f5-tts' own). Writes each as a WAV into the folder given, for Whisper to hear.
//   node short.ts <voices> <texts> <seeds> <least seconds> <out folder>      lists split by |
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Worker } from "file:///d:/m/web/ai-videos/src/python.ts";
import { encodeWav } from "file:///d:/m/web/ai-videos/src/tts.ts";

const root = "d:/m/web/ai-videos";
const models = path.join(root, ".cache/models");
const [voices, texts, seeds, leasts, out] = process.argv.slice(2);
mkdirSync(out!, { recursive: true });
type Said = { rate: number; samples: string; said: string };
const names: Record<string, string> = {};
for (const least of leasts!.split("|")) {
  const worker = new Worker(path.join(root, ".cache/python"), path.join(root, "python/espeech.py"), [
    "--model", path.join(models, "ESpeech/ESpeech-TTS-1_RL-V2"), "--vocoder", path.join(models, "charactr/vocos-mel-24khz"),
    "--accents", path.join(models, "ruaccent/accentuator"), "--voices", path.join(root, "voices/ru"), "--steps", "48", "--least", least,
  ]);
  for (const [t, text] of texts!.split("|").entries()) {
    for (const voice of voices!.split("|")) {
      const row: string[] = [];
      for (const seed of seeds!.split("|").map(Number)) {
        const answer = await worker.ask<Said>({ voice, text, speed: 1, seed });
        const bytes = Buffer.from(answer.samples, "base64");
        const wave = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
        let peak = 0;
        let loud = 0;
        for (const s of wave) {
          peak = Math.max(peak, Math.abs(s));
          if (Math.abs(s) >= 0.02) loud++;
        }
        const name = `least${least}-${voice}-t${t}-s${seed}`;
        names[name] = text;
        writeFileSync(path.join(out!, `${name}.wav`), encodeWav(wave, answer.rate));
        row.push(`${(wave.length / answer.rate).toFixed(2)}s ${peak < 0.02 ? "SILENT" : `loud ${(loud / answer.rate).toFixed(2)}s`}`);
      }
      console.log(`least ${least} ${voice} ${JSON.stringify(text)}: ${row.join(" | ")}`);
    }
  }
  worker.stop();
}
writeFileSync(path.join(out!, "texts.json"), JSON.stringify(names, null, 1));
