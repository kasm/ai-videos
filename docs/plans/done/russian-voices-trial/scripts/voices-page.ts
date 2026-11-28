// A trial, not part of the tool: the page the user picks the voices by, ../listen/voices.html. A row for each
// LibriVox reader tried, the lowest voice first: the reader's own clip, which the voice is made from, then four lines
// of m4-ru said in that voice by each model (voices-espeech and voices-qwen under ../listen, every word marked).
// A cell plays its recording; a row's button plays the clip and then the model's four lines.
//   node voices-page.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([a-zA-Z]:)/, "$1"));
const root = path.join(here, "..");
const listen = path.join(root, "listen");
const json = <T>(file: string): T => JSON.parse(readFileSync(path.join(root, file), "utf8")) as T;

type Line = { line: number; who: string; none: string; all: string };
type Ref = { reader: string; seconds: number; pitch: number; apart: number; from: string; none: string };
type Judged = Record<string, { said: string; same: boolean; off: { word: string; heard: number }[] }>;
const KEYS = ["reader", "anyanov", "kazbek", "vakhter", "myltsev", "strekalov", "sukhaya", "seregina", "sivokhina", "solokha", "sosnovskaya", "honcharyk"];
const LINES = [13, 49, 58, 60];
const MODELS = [["voices-espeech", "ESpeech"], ["voices-qwen", "Qwen3-TTS"]] as const;
/** Under this pitch a voice is called low here, over it high: a man's is mostly under, a woman's over. */
const HIGH = 170;

const judged = existsSync(path.join(root, "judged.json")) ? json<Judged>("judged.json") : {};
const lines = json<Line[]>("lines.json").filter((l) => LINES.includes(l.line));
const voices = KEYS.map((key) => ({ key, ...json<Ref>(`refs/${key}.json`) })).sort((a, b) => a.pitch - b.pitch);
const esc = (s: string): string => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const stressedAt = (word: string, k: number): string => {
  let n = -1;
  return Array.from(word, (ch) => (/[аеёиоуыэюя]/i.test(ch) && ++n === k ? `${ch}́` : ch)).join("");
};

const flagged = MODELS.map(() => 0);
const rows = voices.map((v, n) => {
  const cells = MODELS.flatMap(([folder, model], m) => {
    const row = `${n + 1}-${m}`;
    const said = lines.map((l) => {
      const file = `${folder}/${v.key}/all/${l.line}.wav`;
      if (!existsSync(path.join(listen, file))) return "<td></td>";
      const j = judged[file];
      const hints: string[] = [];
      let flags = "";
      if (j && !j.same) { flags += '<sup class="w">слова</sup>'; hints.push(`Whisper слышит: ${j.said}`); }
      if (j?.off.length) { flags += '<sup class="s">удар.</sup>'; hints.push(`детектор ударения слышит: ${j.off.map((o) => stressedAt(o.word, o.heard)).join(", ")}`); }
      if (flags) flagged[m]!++;
      return `<td><button class="p" data-row="${row}" data-src="${file}" title="${esc([l.none, ...hints].join("\n"))}">▶</button>${flags}</td>`;
    });
    return [`<td class="g"><button class="row" data-row="${row}" title="образец голоса, затем четыре фразы: ${model}">▶ все</button></td>`, ...said];
  });
  return `<tr><td><b>${n + 1}</b></td><td class="t"><b>${esc(v.reader)}</b><br><small>${v.pitch >= HIGH ? "высокий" : "низкий"} голос, ${v.pitch} Гц · речь на ${v.apart} дБ выше шума</small></td>
<td><button class="p" data-row="${n + 1}-0 ${n + 1}-1" data-src="../refs/${v.key}.wav" title="${esc(v.from)}">▶</button></td><td class="t"><small>«${esc(v.none)}»</small></td>${cells.join("")}</tr>`;
});

const head = `<tr><th colspan="4"></th>${MODELS.map(([, model]) => `<th colspan="${lines.length + 1}" class="g">${model}</th>`).join("")}</tr>
<tr><th>№</th><th>чтец</th><th>образец</th><th>что в образце</th>${MODELS.map(() => `<th class="g">подряд</th>${lines.map((l) => `<th title="${esc(l.none)}">фраза ${l.line}</th>`).join("")}`).join("")}</tr>`;
const css = `body{font:15px sans-serif;margin:1.5em}table{border-collapse:collapse}td,th{padding:.3em .5em;border-bottom:1px solid #ddd;text-align:center;vertical-align:middle}
th{position:sticky;top:0;background:#fff;font-weight:normal;font-size:13px}.g{border-left:2px solid #999}th.g{font-weight:bold}td.t{text-align:left;max-width:24em}
small{color:#666}sup{font-size:10px;margin-left:2px}sup.w{color:#c00}sup.s{color:#06c}button{cursor:pointer;border:1px solid #999;border-radius:4px;background:#f4f4f4;padding:.15em .5em}
button.on{background:#ffd54a}li{margin:.3em 0}`;
const script = `const audio=new Audio();let on,queue=[];
function play(b){if(on)on.classList.remove('on');on=b;b.classList.add('on');audio.src=b.dataset.src;audio.play();}
audio.onended=()=>{if(on)on.classList.remove('on');const next=queue.shift();if(next)setTimeout(()=>play(next),300);};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
if(b.classList.contains('row')){queue=[...document.querySelectorAll('button.p')].filter(p=>p.dataset.row.split(' ').includes(b.dataset.row));play(queue.shift());}
else if(b===on&&!audio.paused){audio.pause();queue=[];b.classList.remove('on');}else{queue=[];play(b);}});`;
const lead = `<h1>Голоса из записей LibriVox: какие оставить</h1>
<p>${voices.length} чтецов LibriVox (записи в общественном достоянии), от самого низкого голоса к самому высокому. Голос делается из одного предложения чтеца, секунд семь: это «образец».
Обе модели повторяют его тембр, темп и настроение. Справа четыре фразы из <code>m4-ru</code>, сказанные этим голосом каждой моделью, с меткой ударения на каждом слове.</p>
<p>Кнопка в ячейке играет одну запись; «▶ все» играет образец и за ним четыре фразы модели; повторный щелчок останавливает. Текст фразы виден при наведении мыши.</p>
<p>Фразы: ${lines.map((l) => `<b>${l.line}</b> «${esc(l.none)}»`).join(" · ")}</p>
<p>Подсказки, где слушать внимательнее (решает ваш слух): <sup class="w">слова</sup> значит, что Whisper услышал другие слова; <sup class="s">удар.</sup> значит, что детектор ударения слышит ударение не там.
Записей с подсказкой: ${MODELS.map(([, model], m) => `${model} ${flagged[m]} из ${voices.length * lines.length}`).join(", ")}.</p>`;
writeFileSync(path.join(listen, "voices.html"), `<!doctype html><html lang="ru"><meta charset="utf-8"><title>Голоса LibriVox</title><style>${css}</style>${lead}
<table>${head}\n${rows.join("\n")}</table><script>${script}</script></html>\n`);
console.log(`${path.join(listen, "voices.html")}: ${voices.length} voices; ${voices.map((v, n) => `${n + 1} ${v.key} ${v.pitch} Hz`).join(", ")}`);
