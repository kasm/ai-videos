# A check, not part of the tool: the said lines of some speakers of a compiled scenario, copied from the voice cache
# into a folder, each named by its line, with texts.json: each line's text. And, with --judge, what Whisper heard of
# them (said.json, by scripts/asr.py) beside each text.
#   python who_lines.py <compiled.json> <voice cache> <out folder> <who,who> [--judge]
import json
import os
import re
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
compiled, cache, out, who = sys.argv[1:5]
ACUTE = chr(0x301)
lines = [line for scene in json.load(open(compiled, encoding="utf-8"))["scenes"] for line in scene["lines"] if line.get("action") == "say" and line["who"] in who.split(",")]


def plain(text: str) -> str:
    return re.sub(r"[^а-я ]", "", text.lower().replace(ACUTE, "").replace("ё", "е")).strip()


if "--judge" not in sys.argv:
    os.makedirs(out, exist_ok=True)
    for line in lines:
        shutil.copyfile(os.path.join(cache, line["file"]), os.path.join(out, f"{line['who']}-{line['line']}.wav"))
    json.dump({f"{line['who']}-{line['line']}": line["text"] for line in lines}, open(os.path.join(out, "texts.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(lines)} lines into {out}")
else:
    said = {k.rsplit("/", 1)[-1][:-4]: v for k, v in json.load(open(os.path.join(out, "said.json"), encoding="utf-8")).items()}
    right = 0
    for line in lines:
        name = f"{line['who']}-{line['line']}"
        same = plain(said.get(name, "")) == plain(line["text"])
        right += same
        if not same:
            print(f"  line {line['line']} ({line['who']}): {line['text'].replace(ACUTE, '')}  heard as: {said.get(name, '')}")
    print(f"{right} of {len(lines)} heard word for word")
