# Of the short lines said by short.ts and heard by asr.py: for each least time and each line, how many of the
# recordings are silent, and in how many Whisper hears the line's own words.
import json
import re
import sys
import wave

import numpy as np

sys.stdout.reconfigure(encoding="utf-8")
folder = sys.argv[1]
texts = json.load(open(f"{folder}/texts.json", encoding="utf-8"))
said = {k.rsplit("/", 1)[-1][:-4]: v for k, v in json.load(open(f"{folder}/said.json", encoding="utf-8")).items()}


def plain(text: str) -> str:
    return re.sub(r"[^а-я ]", "", text.lower().replace("ё", "е")).strip()


rows: dict[tuple[str, str], list] = {}
for name, text in texts.items():
    least = name.split("-")[0][5:]
    w = wave.open(f"{folder}/{name}.wav")
    data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32767
    seconds = w.getnframes() / w.getframerate()
    w.close()
    silent = float(np.abs(data).max()) < 0.02 if len(data) else True
    heard = said.get(name, "")
    rows.setdefault((least, text), []).append((silent, plain(heard) == plain(text), seconds, heard, name))
for least in sorted({k[0] for k in rows}, key=float):
    total = [r for k, v in rows.items() if k[0] == least for r in v]
    print(f"== least {least}: {sum(r[0] for r in total)} silent, {sum(r[1] for r in total)} of {len(total)} with the line's words")
    for (l, text), v in rows.items():
        if l != least:
            continue
        other = sorted({r[3] or "(nothing)" for r in v if not r[1]})
        print(f"   {text:14} {np.mean([r[2] for r in v]):.2f}s  silent {sum(r[0] for r in v)}  right {sum(r[1] for r in v)}/{len(v)}  else heard: {', '.join(other)[:150]}")
