# A trial, not part of the tool: what a recording says, by Whisper (openai/whisper-large-v3-turbo, MIT), in Russian.
# For the reader's reference clip (its words and when each is said), and to check that a voice said its line.
#   py-qwen/Scripts/python scripts/asr.py --words refs/librivox/first.wav          each word with its seconds
#   py-qwen/Scripts/python scripts/asr.py --out said.json listen/espeech-py        every wav under a folder
import argparse
import json
import os
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

# This machine's torchcodec lacks FFmpeg's DLLs and fails as it is imported: transformers is told there is none.
sys.modules["torchcodec"] = None  # type: ignore[assignment]

import numpy as np  # noqa: E402
import torch  # noqa: E402
from transformers import pipeline  # noqa: E402


def samples(path: str) -> np.ndarray:
    """A recording as Whisper reads it: 16 kHz, mono, by ffmpeg."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("paths", nargs="+")
    p.add_argument("--words", action="store_true", help="each word with when it is said")
    p.add_argument("--out", help="a JSON file: each recording's path and what it says")
    args = p.parse_args()

    files = []
    for path in args.paths:
        if os.path.isdir(path):
            files += sorted(os.path.join(d, f) for d, _, fs in os.walk(path) for f in fs if f.endswith(".wav"))
        else:
            files.append(path)
    asr = pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo", torch_dtype=torch.float16, device="cuda:0")
    kwargs = {"language": "russian", "task": "transcribe"}
    said = {}
    for k, path in enumerate(files):
        got = asr({"raw": samples(path), "sampling_rate": 16000}, chunk_length_s=30, return_timestamps="word" if args.words else False, generate_kwargs=kwargs)
        said[os.path.relpath(path, root).replace("\\", "/")] = got["text"].strip()
        if args.words:
            for c in got["chunks"]:
                print(f"{c['timestamp'][0]:8.2f} {c['timestamp'][1] if c['timestamp'][1] is not None else -1:8.2f} {c['text']}")
        elif not args.out:
            print(f"{path}: {got['text'].strip()}")
        elif k % 50 == 0:
            print(f"{k} of {len(files)}", flush=True)
    if args.out:
        json.dump(said, open(args.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


main()
