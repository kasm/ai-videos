# A trial, not part of the tool: what each reader fetched by fetch_readers.py says, word by word with its seconds, by
# Whisper (openai/whisper-large-v3-turbo), to find a sentence to make a voice from.
# Writes refs/librivox/<key>.words.json: [[from, to, word], ...].
#   py-qwen/Scripts/python scripts/reader_words.py [key ...]
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("HF_HUB_OFFLINE", "1")
sys.modules["torchcodec"] = None  # type: ignore[assignment]

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
import torch  # noqa: E402
import torchaudio  # noqa: E402
from transformers import pipeline  # noqa: E402

folder = os.path.join(root, "refs/librivox")
keys = sys.argv[1:] or list(json.load(open(os.path.join(folder, "candidates.json"), encoding="utf-8")))
asr = pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo", torch_dtype=torch.float16, device="cuda:0")
for key in keys:
    out = os.path.join(folder, f"{key}.words.json")
    if os.path.exists(out):
        continue
    wave, rate = sf.read(os.path.join(folder, f"{key}.wav"), dtype="float32")
    wave16 = torchaudio.functional.resample(torch.from_numpy(wave), rate, 16000).numpy().astype(np.float32)
    got = asr({"raw": wave16, "sampling_rate": 16000}, chunk_length_s=30, return_timestamps="word", generate_kwargs={"language": "russian", "task": "transcribe"})
    words = [[c["timestamp"][0], c["timestamp"][1] if c["timestamp"][1] is not None else c["timestamp"][0] + 0.3, c["text"].strip()] for c in got["chunks"]]
    json.dump(words, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    print(f"{key}: {len(words)} words; {got['text'].strip()[:160]}", flush=True)
