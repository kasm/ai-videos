# A trial, not part of the tool: the Qwen3-TTS stress fine-tune (siriusfreak/qwen3-tts-12hz-1.7b-ru-stress-cf) as
# its page runs it (qwen-tts, in Python, bf16 on the GPU), saying the lines of ../lines.json. A mark is the tool's own:
# an acute after the stressed vowel. The reference's text has no mark, as in the model's training. A way is the line's:
#   none  no mark    tool  the tool's marks
#   all   every word of two vowels or more, by RUAccent; a word of one vowel, or with ё, has none, as in its training
# Writes ../listen/qwen-py/<voice>/<way>/<line>.wav (24 kHz) and ../qwen-py.times.json.
#   py-qwen/Scripts/python scripts/qwen_py.py [--voices supertonic,reader] [--ways none,tool,all] [--lines 13,15]
import argparse
import json
import os
import re
import sys
import time

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from qwen_tts import Qwen3TTSModel  # noqa: E402

ACUTE = "́"
VOWELS = "аеёиоуыэюя"


def as_trained(text: str) -> str:
    """Every mark but those the model never saw: on a word of one vowel, or with ё."""
    def one(m: re.Match) -> str:
        word = m.group(0)
        bare = word.replace(ACUTE, "").lower()
        return word.replace(ACUTE, "") if "ё" in bare or sum(ch in VOWELS for ch in bare) < 2 else word
    return re.sub(r"[А-Яа-яЁё́]+", one, text)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--voices", default="supertonic,reader")
    p.add_argument("--ways", default="none,tool,all")
    p.add_argument("--lines", default="")
    p.add_argument("--out", default="qwen-py")
    p.add_argument("--seed", type=int, default=0, help="added to the line's number, which is its seed")
    args = p.parse_args()

    lines = json.load(open(os.path.join(root, "lines.json"), encoding="utf-8"))
    if args.lines:
        only = {int(n) for n in args.lines.split(",")}
        lines = [line for line in lines if line["line"] in only]

    began = time.perf_counter()
    tts = Qwen3TTSModel.from_pretrained(os.path.join(root, "models/qwen-ru"), device_map="cuda:0", dtype=torch.bfloat16)
    print(f"loaded in {time.perf_counter() - began:.1f} s", flush=True)

    times_file = os.path.join(root, f"{args.out}.times.json")
    times = json.load(open(times_file, encoding="utf-8")) if os.path.exists(times_file) else {}
    for voice in args.voices.split(","):
        ref = json.load(open(os.path.join(root, f"refs/{voice}.json"), encoding="utf-8"))
        prompt = tts.create_voice_clone_prompt(ref_audio=os.path.join(root, f"refs/{voice}.wav"), ref_text=ref["none"])[0]
        for way in args.ways.split(","):
            folder = os.path.join(root, "listen", args.out, voice, way)
            os.makedirs(folder, exist_ok=True)
            for line in lines:
                # A line the tool marks nothing in is the line with no mark, said already: the same text and seed.
                if way == "tool" and line["tool"] == line["none"]:
                    continue
                text = as_trained(line[way]) if way == "all" else line[way]
                torch.manual_seed(line["line"] + args.seed)
                began = time.perf_counter()
                wavs, rate = tts.generate_voice_clone(text=text, language="Russian", voice_clone_prompt=[prompt])
                torch.cuda.synchronize()
                took = time.perf_counter() - began
                wave = np.asarray(wavs[0], dtype=np.float32)
                sf.write(os.path.join(folder, f"{line['line']}.wav"), wave, rate, subtype="PCM_16")
                times[f"{voice}/{way}/{line['line']}"] = {"took": round(took, 2), "seconds": round(len(wave) / rate, 2), "text": text}
                print(f"{voice}/{way}/{line['line']}: {took:.1f} s for {len(wave) / rate:.1f} s  {text}", flush=True)
            json.dump(times, open(times_file, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


main()
