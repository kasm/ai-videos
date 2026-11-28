# A trial, not part of the tool: ESpeech-TTS-1 RL-V2 as its page runs it (f5-tts, in Python), saying the lines of
# ../lines.json. A mark is ESpeech's: a + before the stressed vowel. A way is a marking, of the line and of the
# reference's text alike, as the page's demo gives both to RUAccent:
#   none  no mark    tool  the tool's marks    all  every word, by RUAccent (what the demo does to a text with no +)
# Writes ../listen/espeech-py/<voice>/<way>/<line>.wav (24 kHz) and ../espeech-py.times.json.
#   py-espeech/Scripts/python scripts/espeech_py.py [--voices supertonic,reader] [--ways none,tool,all] [--lines 13,15]
import argparse
import json
import os
import sys
import time

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import soundfile as sf  # noqa: E402
import torch  # noqa: E402
import torchaudio  # noqa: E402


def load_wav(path, *_, **__):
    """torchaudio.load, by soundfile: this machine's torchaudio reads through torchcodec, which lacks FFmpeg's DLLs."""
    data, rate = sf.read(str(path), dtype="float32", always_2d=True)
    return torch.from_numpy(data.T.copy()), rate


torchaudio.load = load_wav

from f5_tts.infer.utils_infer import infer_process, load_model, load_vocoder, preprocess_ref_audio_text  # noqa: E402
from f5_tts.model import DiT  # noqa: E402

MODEL_CFG = dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4)  # the page's
ACUTE = "́"
VOWELS = "аеёиоуыэюяАЕЁИОУЫЭЮЯ"


def plus(text: str) -> str:
    """The tool's mark, an acute after the vowel, as ESpeech's: a + before it."""
    out = []
    for ch in text:
        if ch == ACUTE and out and out[-1] in VOWELS:
            out.insert(len(out) - 1, "+")
        else:
            out.append(ch)
    return "".join(out)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--voices", default="supertonic,reader")
    p.add_argument("--ways", default="none,tool,all")
    p.add_argument("--lines", default="")
    p.add_argument("--nfe", type=int, default=48, help="the demo's slider begins at 48")
    p.add_argument("--out", default="espeech-py")
    args = p.parse_args()

    lines = json.load(open(os.path.join(root, "lines.json"), encoding="utf-8"))
    if args.lines:
        only = {int(n) for n in args.lines.split(",")}
        lines = [line for line in lines if line["line"] in only]

    began = time.perf_counter()
    model = load_model(DiT, MODEL_CFG, os.path.join(root, "models/espeech/espeech_tts_rlv2.pt"), vocab_file=os.path.join(root, "models/espeech/vocab.txt"))
    vocoder = load_vocoder()
    print(f"loaded in {time.perf_counter() - began:.1f} s", flush=True)

    times_file = os.path.join(root, f"{args.out}.times.json")
    times = json.load(open(times_file, encoding="utf-8")) if os.path.exists(times_file) else {}
    for voice in args.voices.split(","):
        ref = json.load(open(os.path.join(root, f"refs/{voice}.json"), encoding="utf-8"))
        for way in args.ways.split(","):
            ref_audio, ref_text = preprocess_ref_audio_text(os.path.join(root, f"refs/{voice}.wav"), plus(ref[way]), show_info=lambda *_: None)
            folder = os.path.join(root, "listen", args.out, voice, way)
            os.makedirs(folder, exist_ok=True)
            for line in lines:
                # A line the tool marks nothing in is the line with no mark, said already: the same text and seed.
                if way == "tool" and line["tool"] == line["none"] and ref["tool"] == ref["none"]:
                    continue
                text = plus(line[way])
                torch.manual_seed(line["line"])
                began = time.perf_counter()
                wave, rate, _ = infer_process(ref_audio, ref_text, text, model, vocoder, cross_fade_duration=0.15, nfe_step=args.nfe, speed=1.0, show_info=lambda *_: None, progress=None)
                torch.cuda.synchronize()
                took = time.perf_counter() - began
                sf.write(os.path.join(folder, f"{line['line']}.wav"), wave, rate, subtype="PCM_16")
                times[f"{voice}/{way}/{line['line']}"] = {"took": round(took, 2), "seconds": round(len(wave) / rate, 2), "text": text}
                print(f"{voice}/{way}/{line['line']}: {took:.1f} s for {len(wave) / rate:.1f} s  {text}", flush=True)
            json.dump(times, open(times_file, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


main()
