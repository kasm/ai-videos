// A trial's throwaway: where the Node script's numbers part from Python's, for one line.
import { readFileSync } from "node:fs";
import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const root = path.join(here, "..");
const e = JSON.parse(readFileSync(path.join(root, "onnx/espeech/expected-reader.json"), "utf8"));
const vocab = readFileSync(path.join(root, "onnx/espeech/vocab.txt"), "utf8").split("\n");
const r = e.lines["13"];
console.log("text", JSON.stringify(r.text));
console.log("symbols", r.symbols.length, "ids", r.ids.length, "first ids", r.ids.slice(0, 12).join(","));
console.log("vocab rows", vocab.length, "row of М:", vocab.indexOf("М"), "row of +:", vocab.indexOf("+"), "has CR:", vocab.some((v) => v.includes("\r")));
const map = new Map(vocab.map((row, i) => [row, i] as const));
const mine = r.symbols.map((s: string) => map.get(s) ?? 0);
const at = mine.findIndex((v: number, i: number) => v !== r.ids[i]);
console.log("first difference at", at, at >= 0 ? [JSON.stringify(r.symbols[at]), mine[at], r.ids[at], JSON.stringify(vocab[r.ids[at]])] : "");
