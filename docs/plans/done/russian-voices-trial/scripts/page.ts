// A trial, not part of the tool: the page the user hears the voices by, ../listen/listen.html. A row for each said
// line of m4-ru, a column for each way it was said: Supertonic's as the video has it, then each model, in each of
// the two voices, with no mark, with the tool's marks and with every word marked. A cell plays its recording; a
// column's button plays the lines one after another, as the video does. Only the recordings that are there are shown.
//   node page.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const root = path.join(here, "..");
const listen = path.join(root, "listen");
const json = <T>(file: string): T => JSON.parse(readFileSync(path.join(root, file), "utf8")) as T;
const maybe = <T>(file: string): T | undefined => (existsSync(path.join(root, file)) ? json<T>(file) : undefined);

type Line = { line: number; who: string; voice: string; none: string; tool: string; all: string; supertonic: string; seconds: number };
type Ref = { voice: string; seconds: number; none: string; tool: string; all: string; from?: string };
type Times = Record<string, { took: number; seconds: number; text: string }>;
/** What judge.py heard in a recording: its words by Whisper, and the words whose stress the detector hears elsewhere. */
type Judged = Record<string, { said: string; same: boolean; off: { word: string; heard: number; expected: number[]; margin: number }[]; unheard: number }>;
const judged = maybe<Judged>("judged.json") ?? {};
/** A word stressed on its vowel numbered, as the detector heard it. */
const stressedAt = (word: string, k: number): string => {
  let n = -1;
  return Array.from(word, (ch) => (/[аеёиоуыэюя]/i.test(ch) && ++n === k ? `${ch}́` : ch)).join("");
};
const lines = json<Line[]>("lines.json");
const WAYS = [["none", "без меток"], ["tool", "метки инструмента"], ["all", "каждое слово"]] as const;
const VOICES = [["supertonic", "S", "голос из фразы Supertonic (ru_m1)"], ["reader", "Ч", "голос чтеца LibriVox"]] as const;
/** Each run of a model: its folder in ../listen, what it is, and how it was run. */
const RUNS: { folder: string; model: string; how: string }[] = [
  { folder: "espeech-py", model: "ESpeech", how: "Python, как у авторов (f5-tts, GPU)" },
  { folder: "qwen-py", model: "Qwen3-TTS", how: "Python, как у авторов (qwen-tts, GPU)" },
  { folder: "qwen-cpp", model: "Qwen3-TTS", how: "без Python (qwentts.cpp)" },
  { folder: "espeech-node-48", model: "ESpeech", how: "без Python (Node, ONNX, GPU через DirectML), 48 шагов" },
  { folder: "espeech-node-32", model: "ESpeech", how: "без Python (Node, ONNX, GPU через DirectML), 32 шага" },
  // Python given the very noise Node starts a line from (espeech_same_noise.py): what differs from Node's 48 steps
  // is then the program's, and not the draw's.
  { folder: "espeech-py-same", model: "ESpeech", how: "Python, 48 шагов, с тем же начальным шумом, что у Node: сравнивать с колонкой 15" },
];
/** What the user knows of m4-ru: the words Supertonic stressed wrong, and those a mark spoiled (word-stress.md). */
const KNOWN: Record<number, string> = {
  15: "«Серёга»: с меткой ё читалось как е",
  25: "«худой»: с меткой читалось «худай»",
  30: "«конечно»: с меткой чн читалось как пишется",
  44: "«сегодня»: с меткой г читалось как пишется",
  49: "«другого»: с меткой г читалось как пишется",
  57: "«как-нибудь»: RUAccent помечает «как-нибу́дь», а верно «ка́к-нибудь»: ошибка разметки в колонках «каждое слово»",
  58: "«молодость»: было неверное ударение (помечено в тексте)",
  60: "«дела»: было неверное ударение",
  70: "«другом»: было неверное ударение",
  72: "«стоит»: было неверное ударение",
};

type Column = { n: number; group: string; title: string; hint: string; file: (line: Line) => string | undefined; text: (line: Line) => string };
const columns: Column[] = [{ n: 1, group: "Supertonic", title: "как сейчас", hint: "голоса видео, как оно сделано сегодня", file: (l) => l.supertonic, text: (l) => l.tool }];
const summary: string[] = [];
for (const run of RUNS) {
  const times = maybe<Times>(`${run.folder}.times.json`) ?? {};
  let any = false;
  for (const [voice, letter, voiceName] of VOICES) {
    for (const [way, wayName] of WAYS) {
      // A line the tool marks nothing in is the same text as with no mark: it was said once, and is shown once.
      const file = (l: Line): string | undefined => {
        const own = `${run.folder}/${voice}/${way}/${l.line}.wav`;
        if (existsSync(path.join(listen, own))) return own;
        const same = `${run.folder}/${voice}/none/${l.line}.wav`;
        return way === "tool" && l.tool === l.none && existsSync(path.join(listen, same)) ? same : undefined;
      };
      if (!lines.some(file)) continue;
      any = true;
      columns.push({
        n: columns.length + 1,
        group: `${run.model} · ${run.how} · ${letter}: ${voiceName}`,
        title: wayName,
        hint: `${run.model}, ${voiceName}, ${wayName}`,
        file,
        text: (l) => times[`${voice}/${way}/${l.line}`]?.text ?? times[`${voice}/none/${l.line}`]?.text ?? l[way],
      });
    }
  }
  const took = Object.values(times);
  if (any && took.length) {
    const sum = (f: (t: { took: number; seconds: number }) => number) => took.reduce((s, t) => s + f(t), 0);
    summary.push(`<li><b>${run.model}</b>, ${run.how}: в среднем ${(sum((t) => t.took) / took.length).toFixed(1)} с на фразу (${(sum((t) => t.took) / sum((t) => t.seconds)).toFixed(2)} с на секунду звука), ${took.length} фраз.</li>`);
  }
}

const esc = (s: string): string => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const groups: { name: string; span: number }[] = [];
for (const c of columns) groups.at(-1)?.name === c.group ? groups.at(-1)!.span++ : groups.push({ name: c.group, span: 1 });

const refs = VOICES.flatMap(([voice, letter, name]) => {
  const ref = maybe<Ref>(`refs/${voice}.json`);
  return ref ? [`<li><button class="p" data-src="../refs/${voice}.wav">▶</button> <b>${letter}</b>: ${name}, ${ref.seconds} с${ref.from ? `, ${esc(ref.from)}` : ""}: «${esc(ref.none)}»</li>`] : [];
});

const head = `<tr><th colspan="3"></th>${groups.map((g) => `<th colspan="${g.span}" class="g">${esc(g.name)}</th>`).join("")}</tr>
<tr><th>стр.</th><th>кто</th><th>фраза</th>${columns.map((c) => `<th title="${esc(c.hint)}"><b>${c.n}</b><br>${c.title}<br><button class="col" data-col="${c.n}">▶ все</button></th>`).join("")}</tr>`;
const heard = columns.map(() => ({ lines: 0, words: 0, stress: 0 }));
const rows = lines.map((l) => {
  const cells = columns.map((c, k) => {
    const file = c.file(l);
    if (!file) return "<td></td>";
    const differs = c.n > 1 && c.text(l) !== l.none;
    const j = judged[file];
    const hints: string[] = [];
    let flags = "";
    if (j) {
      heard[k]!.lines++;
      if (!j.same) { heard[k]!.words++; flags += '<sup class="w">слова</sup>'; hints.push(`Whisper слышит: ${j.said}`); }
      if (j.off.length) { heard[k]!.stress += j.off.length; flags += '<sup class="s">удар.</sup>'; hints.push(`детектор ударения слышит: ${j.off.map((o) => stressedAt(o.word, o.heard)).join(", ")}`); }
    }
    return `<td><button class="p${differs ? " m" : ""}" data-col="${c.n}" data-src="${file}" title="${esc([c.text(l), ...hints].join("\n"))}">▶</button>${flags}</td>`;
  });
  const known = KNOWN[l.line];
  return `<tr${known ? ' class="known"' : ""}><td>${l.line}</td><td>${l.who}</td><td class="t">${esc(l.none)}${known ? `<br><small>${esc(known)}</small>` : ""}${l.all !== l.none ? `<br><small class="a">${esc(l.all)}</small>` : ""}</td>${cells.join("")}</tr>`;
});

const css = `body{font:15px sans-serif;margin:1.5em}table{border-collapse:collapse}td,th{padding:.2em .45em;border-bottom:1px solid #ddd;text-align:center;vertical-align:middle}
th{position:sticky;top:0;background:#fff;font-weight:normal;font-size:13px}th.g{border-left:2px solid #999;font-weight:bold}td.t{text-align:left;max-width:30em}
small{color:#a40}small.a{color:#777}tr.known{background:#fff6e0}sup{font-size:10px;margin-left:2px}sup.w{color:#c00}sup.s{color:#06c}tr.sum td{font-size:12px;border-top:2px solid #999}button{cursor:pointer;border:1px solid #999;border-radius:4px;background:#f4f4f4;padding:.15em .5em}
button.m{background:#dff0ff}button.on{background:#ffd54a}li{margin:.3em 0}`;
const script = `const audio=new Audio();let on,queue=[];
function play(b){if(on)on.classList.remove('on');on=b;b.classList.add('on');audio.src=b.dataset.src;audio.play();b.scrollIntoView({block:'nearest'});}
audio.onended=()=>{if(on)on.classList.remove('on');const next=queue.shift();if(next)setTimeout(()=>play(next),250);};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
if(b.classList.contains('col')){queue=[...document.querySelectorAll('button.p[data-col="'+b.dataset.col+'"]')];play(queue.shift());}
else if(b===on&&!audio.paused){audio.pause();queue=[];b.classList.remove('on');}else{queue=[];play(b);}});`;
const lead = `<h1>Русские голоса: ESpeech и Qwen3-TTS рядом с Supertonic</h1>
<p>Все ${lines.length} фраз мультфильма <code>m4-ru</code>. Кнопка в ячейке играет одну фразу; «▶ все» под номером колонки играет фразы подряд, как в видео; повторный щелчок останавливает.
Голубая кнопка: текст фразы в этой колонке с метками (наведите мышь, чтобы увидеть, что получила модель). Жёлтые строки: слова, которые в <code>m4-ru</code> раньше звучали неверно или портились от метки.
Серым под фразой: она же с метками на каждом слове (RUAccent).</p>
<p>Подсказки, где слушать внимательнее (решает ваш слух, не они): <sup class="w">слова</sup> значит, что распознаватель речи Whisper услышал в записи другие слова;
<sup class="s">удар.</sup> значит, что детектор ударения (идёт вместе с моделью Qwen, сам ошибается примерно в 2 словах из 100) слышит ударение не там, где его ставит RUAccent.
Что именно они услышали, видно при наведении мыши; итог по колонке в последней строке таблицы.</p>
<p>Образцы голосов (у обеих моделей своих голосов нет, голос берётся из записи в несколько секунд):</p><ul>${refs.join("")}</ul>
${summary.length ? `<p>Время на этой машине:</p><ul>${summary.join("")}</ul>` : ""}`;
writeFileSync(path.join(listen, "listen.html"), `<!doctype html><html lang="ru"><meta charset="utf-8"><title>Русские голоса</title><style>${css}</style>${lead}
<table>${head}\n${rows.join("\n")}
<tr class="sum"><td colspan="3">подсказки по колонке: фраз с другими словами / слов с ударением не там</td>${heard.map((h) => `<td>${h.lines ? `${h.words} / ${h.stress}` : ""}</td>`).join("")}</tr></table><script>${script}</script></html>\n`);
console.log(`${path.join(listen, "listen.html")}: ${lines.length} lines, ${columns.length} columns`);
