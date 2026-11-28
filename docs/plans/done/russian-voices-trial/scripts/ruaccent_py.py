# A trial, not part of the tool: RUAccent itself, in Python, as ESpeech's page runs it, on the lines of ../lines.json
# and the reference texts given; beside each, what the earlier trial's port to Node marked (the `all` of lines.ts).
# Writes ../ruaccent-py.json: each line's number and its text with a `+` before each stressed vowel.
#   py-espeech/Scripts/python scripts/ruaccent_py.py
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

from ruaccent import RUAccent  # noqa: E402

ACUTE = "́"
VOWELS = "аеёиоуыэюяАЕЁИОУЫЭЮЯ"


def plus(text: str) -> str:
    """The tool's mark, an acute after the vowel, as RUAccent's: a + before it."""
    out = []
    for ch in text:
        if ch == ACUTE and out and out[-1] in VOWELS:
            out.insert(len(out) - 1, "+")
        else:
            out.append(ch)
    return "".join(out)


accentizer = RUAccent()
accentizer.load(omograph_model_size="turbo3.1", use_dictionary=True, tiny_mode=False)

lines = json.load(open(os.path.join(root, "lines.json"), encoding="utf-8"))
out, differ = [], 0
for line in lines:
    got = accentizer.process_all(line["none"])
    port = plus(line["all"])
    same = got == port
    differ += not same
    out.append({"line": line["line"], "plus": got, "same": same})
    print(f"{line['line']:>3} {got}" + ("" if same else f"\n    {port}   <- the port"))
for text in sys.argv[1:]:
    print("    " + accentizer.process_all(text))
json.dump(out, open(os.path.join(root, "ruaccent-py.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(lines)} lines, {differ} where the port marks otherwise")
