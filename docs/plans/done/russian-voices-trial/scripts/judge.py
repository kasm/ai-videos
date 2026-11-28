# A trial, not part of the tool: what each recording under ../listen says, judged by two networks, for a hint of
# where to listen; the user's ear decides.
#   said    its words, by Whisper (openai/whisper-large-v3-turbo, MIT)
#   stress  the vowel each word is stressed on, by meter2, the detector that comes with the Qwen fine-tune
#           (models/qwen-ru/meter: a research tool, its page says; right on about 98 words of 100)
# A word's expected stress is RUAccent's (the `all` of ../lines.json; a word with ё, on its ё). Writes ../judged.json:
# for each recording what it said, and its words whose stress the detector hears elsewhere than expected.
#   py-qwen/Scripts/python scripts/judge.py [folder under listen ...]      (those already judged are kept)
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("METER2_HEAD", os.path.join(root, "models/qwen-ru/meter/head.pt"))
os.environ.setdefault("METER2_DEVICE", "cuda")
# This machine's torchcodec lacks FFmpeg's DLLs and fails as it is imported: transformers is told there is none.
sys.modules["torchcodec"] = None  # type: ignore[assignment]

import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from transformers import pipeline  # noqa: E402

# The detector's head is a pickle from the model's page: it is read as weights alone, so that it runs no code.
_load = torch.load
torch.load = lambda *a, **k: _load(*a, **{**k, "weights_only": True})
sys.path.insert(0, os.path.join(root, "models/qwen-ru/meter"))
import meter2  # noqa: E402

ACUTE = "́"
V = "аеёиоуыэюя"
WORD = re.compile(r"[А-Яа-яЁё́]+(?:-[А-Яа-яЁё́]+)*")


def expected(marked: str) -> list[list[int]]:
    """For each word of a line marked all through, as the detector counts words: the vowels that may be stressed."""
    out = []
    for word in WORD.findall(marked):
        at, k = [], -1
        for ch in word:
            if ch.lower() in V:
                k += 1
                if ch.lower() == "ё":
                    at.append(k)
            elif ch == ACUTE and k >= 0:
                at.append(k)
        out.append(sorted(set(at)) if k >= 1 else [])  # a word of one vowel has nothing to get wrong
    return out


def plain(text: str) -> list[str]:
    return re.findall(r"[а-яё0-9a-z]+", text.lower().replace(ACUTE, "").replace("+", "").replace("ё", "е"))


def main() -> None:
    lines = {line["line"]: line for line in json.load(open(os.path.join(root, "lines.json"), encoding="utf-8"))}
    out_file = os.path.join(root, "judged.json")
    judged = json.load(open(out_file, encoding="utf-8")) if os.path.exists(out_file) else {}
    listen = os.path.join(root, "listen")
    folders = sys.argv[1:] or sorted(f for f in os.listdir(listen) if os.path.isdir(os.path.join(listen, f)))
    files = sorted(os.path.relpath(os.path.join(d, f), listen).replace("\\", "/") for folder in folders for d, _, fs in os.walk(os.path.join(listen, folder)) for f in fs if f.endswith(".wav"))
    files = [f for f in files if f not in judged]
    print(f"{len(files)} recordings to judge", flush=True)
    if not files:
        return
    asr = pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo", torch_dtype=torch.float16, device="cuda:0")
    for k, file in enumerate(files):
        line = lines[int(os.path.basename(file)[:-4])]
        wave, rate = sf.read(os.path.join(listen, file), dtype="float32")
        said = asr({"raw": meter2.to16k(wave, rate), "sampling_rate": 16000}, generate_kwargs={"language": "russian", "task": "transcribe"})["text"].strip()
        off, unheard = [], 0
        for got, want in zip(meter2.judge(wave, rate, line["none"]), expected(line["all"])):
            if not want:
                continue
            if got["best"] is None:
                unheard += 1
            elif got["best"] not in want:
                off.append({"word": got["word"], "heard": got["best"], "expected": want, "margin": round(got["margin"], 2)})
        judged[file] = {"said": said, "same": plain(said) == plain(line["none"]), "off": off, "unheard": unheard, "seconds": round(len(wave) / rate, 2)}
        if k % 25 == 0:
            print(f"{k} of {len(files)}: {file}: {said} {off}", flush=True)
            json.dump(judged, open(out_file, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(judged, open(out_file, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


main()
