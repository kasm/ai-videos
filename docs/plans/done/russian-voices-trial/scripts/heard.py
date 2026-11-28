# A trial, not part of the tool: ../judged.json summed up by column (run, voice, way): how many recordings, in how
# many Whisper heard other words, and how many words the stress detector heard stressed elsewhere than expected.
#   python scripts/heard.py [--list]      --list: each such recording too
import json
import os
import sys
from collections import defaultdict

sys.stdout.reconfigure(encoding="utf-8")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
judged = json.load(open(os.path.join(root, "judged.json"), encoding="utf-8"))
V = "аеёиоуыэюя"


def at(word: str, k: int) -> str:
    n, out = -1, ""
    for ch in word:
        out += ch
        if ch.lower() in V:
            n += 1
            if n == k:
                out += "́"
    return out


cols = defaultdict(lambda: {"n": 0, "words": [], "off": []})
for file, j in judged.items():
    col, line = os.path.dirname(file), os.path.basename(file)[:-4]
    c = cols[col]
    c["n"] += 1
    if not j["same"]:
        c["words"].append(f"{line}: {j['said']}")
    c["off"] += [f"{line}: {at(o['word'], o['heard'])} ({o['margin']})" for o in j["off"]]
for col, c in sorted(cols.items()):
    print(f"{col:28} {c['n']:3} clips | other words in {len(c['words']):2} | stress elsewhere in {len(c['off']):2} words")
    if "--list" in sys.argv:
        for w in c["words"]:
            print(f"      words  {w}")
        for o in c["off"]:
            print(f"      stress {o}")
