# A trial, not part of the tool: what the export of ESpeech to ONNX, and the Node script that runs it, start from.
#   1. onnx/espeech/espeech_ema.safetensors: the half of ESpeech's checkpoint that is used (its EMA weights), as the
#      exporter reads a model, with vocab.txt beside it.
#   2. refs/<voice>-f5.wav: the voice's recording as f5-tts gives it to the model (silent edges cut, 50 ms of
#      silence after), so that Node starts from the samples Python did.
#   3. onnx/espeech/expected.json: for each line, every word marked, what f5-tts gives the model in Python: the
#      reference's text and the line as symbols, their numbers in the vocabulary, and the length asked for, in
#      frames. The Node script must come to the same numbers by itself.
#   py-espeech/Scripts/python scripts/espeech_onnx_prep.py [--voice reader]
import argparse
import json
import os
import shutil
import sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))

import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from f5_tts.infer.utils_infer import hop_length, preprocess_ref_audio_text  # noqa: E402
from f5_tts.model.utils import convert_char_to_pinyin  # noqa: E402
from safetensors.torch import save_file  # noqa: E402

ACUTE = "́"
VOWELS = "аеёиоуыэюяАЕЁИОУЫЭЮЯ"


def plus(text: str) -> str:
    out = []
    for ch in text:
        if ch == ACUTE and out and out[-1] in VOWELS:
            out.insert(len(out) - 1, "+")
        else:
            out.append(ch)
    return "".join(out)


p = argparse.ArgumentParser()
p.add_argument("--voice", default="reader")
args = p.parse_args()

out = os.path.join(root, "onnx/espeech")
os.makedirs(out, exist_ok=True)
ema = os.path.join(out, "espeech_ema.safetensors")
if not os.path.exists(ema):
    ck = torch.load(os.path.join(root, "models/espeech/espeech_tts_rlv2.pt"), map_location="cpu", weights_only=True)
    save_file({k: v.contiguous() for k, v in ck["ema_model_state_dict"].items()}, ema)
    del ck
shutil.copyfile(os.path.join(root, "models/espeech/vocab.txt"), os.path.join(out, "vocab.txt"))
with open(os.path.join(out, "vocab.txt"), encoding="utf-8") as f:
    vocab = {row[:-1]: i for i, row in enumerate(f)}

ref = json.load(open(os.path.join(root, f"refs/{args.voice}.json"), encoding="utf-8"))
temp, ref_text = preprocess_ref_audio_text(os.path.join(root, f"refs/{args.voice}.wav"), plus(ref["all"]), show_info=lambda *_: None)
wave, rate = sf.read(temp, dtype="int16")
assert rate == 24000 and wave.ndim == 1, (rate, wave.shape)
sf.write(os.path.join(root, f"refs/{args.voice}-f5.wav"), wave, rate, subtype="PCM_16")
if len(ref_text[-1].encode("utf-8")) == 1:  # as infer_batch_process does once more
    ref_text += " "
ref_frames = len(wave) // hop_length

lines = json.load(open(os.path.join(root, "lines.json"), encoding="utf-8"))
expected = {"voice": args.voice, "wav": f"refs/{args.voice}-f5.wav", "ref_text": ref_text, "ref_frames": ref_frames, "lines": {}}
for line in lines:
    text = plus(line["all"])
    symbols = convert_char_to_pinyin([ref_text + text])[0]
    speed = 0.3 if len(text.encode("utf-8")) < 10 else 1.0
    frames = ref_frames + int(ref_frames / len(ref_text.encode("utf-8")) * len(text.encode("utf-8")) / speed)
    expected["lines"][str(line["line"])] = {"text": text, "symbols": symbols, "ids": [vocab.get(s, 0) for s in symbols], "frames": frames}
json.dump(expected, open(os.path.join(out, f"expected-{args.voice}.json"), "w", encoding="utf-8"), ensure_ascii=False)
unknown = sorted({s for row in expected["lines"].values() for s in row["symbols"] if s not in vocab})
print(f"{ema}: {os.path.getsize(ema)} bytes; the reference: {len(wave) / rate:.2f} s, {ref_frames} frames, «{ref_text}»; {len(lines)} lines; symbols the vocabulary lacks: {unknown}")
