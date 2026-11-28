# A trial, not part of the tool: is ESpeech from Node (espeech-node.ts, the ONNX graphs) the same sound as f5-tts
# in Python? The two draw their starting noise otherwise, so their recordings always differ. Here Python is given
# the very noise Node draws for a line (its mulberry32 and Box and Muller, said again below), and says the line as
# espeech_py.py does. Its recording is then compared with Node's: were the two the same model run the same way,
# they would differ only by rounding.
# Writes ../listen/espeech-py-same/<voice>/all/<line>.wav, and says for each line how near Node's recordings are.
#   py-espeech/Scripts/python scripts/espeech_same_noise.py [--lines 13,49,58,60,61] [--nfe 48] [--against espeech-node-48,espeech-node-try]
import argparse
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
import torch  # noqa: E402
import torchaudio  # noqa: E402


def load_wav(path, *_, **__):
    data, rate = sf.read(str(path), dtype="float32", always_2d=True)
    return torch.from_numpy(data.T.copy()), rate


torchaudio.load = load_wav

from f5_tts.infer.utils_infer import infer_process, load_model, load_vocoder, preprocess_ref_audio_text  # noqa: E402
from f5_tts.model import DiT  # noqa: E402

MODEL_CFG = dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4)
ACUTE = "́"
VOWELS = "аеёиоуыэюяАЕЁИОУЫЭЮЯ"
M = np.uint64(0xFFFFFFFF)


def plus(text: str) -> str:
    out = []
    for ch in text:
        if ch == ACUTE and out and out[-1] in VOWELS:
            out.insert(len(out) - 1, "+")
        else:
            out.append(ch)
    return "".join(out)


def noise_of(seed: int, length: int) -> np.ndarray:
    """espeech-node.ts's noiseOf: mulberry32's uniforms, two for each pair of normal numbers."""
    pairs = (length + 1) // 2
    k = np.arange(1, 2 * pairs + 1, dtype=np.uint64)
    a = (np.uint64(seed) + k * np.uint64(0x6D2B79F5)) & M
    t = ((a ^ (a >> np.uint64(15))) * (a | np.uint64(1))) & M
    t = t ^ ((t + (((t ^ (t >> np.uint64(7))) * (t | np.uint64(61))) & M)) & M)
    u = ((t ^ (t >> np.uint64(14))) & M).astype(np.float64) / 4294967296.0
    r = np.sqrt(-2.0 * np.log(1.0 - u[0::2]))
    angle = 2.0 * np.pi * u[1::2]
    noise = np.empty(2 * pairs, dtype=np.float64)
    noise[0::2] = r * np.cos(angle)
    noise[1::2] = r * np.sin(angle)
    return noise[:length].astype(np.float32)


def mel_db(wave: np.ndarray) -> np.ndarray:
    """A recording as decibels in 80 mel bands, a column each 12.5 ms: what is heard of it, roughly."""
    spec = torchaudio.transforms.MelSpectrogram(sample_rate=24000, n_fft=1024, hop_length=300, n_mels=80, power=1)(torch.from_numpy(wave))
    return (20 * torch.log10(spec.clamp(min=1e-4))).numpy()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--voice", default="reader")
    p.add_argument("--lines", default="13,49,58,60,61")
    p.add_argument("--nfe", type=int, default=48)
    p.add_argument("--against", default="espeech-node-48,espeech-node-try,espeech-py")
    args = p.parse_args()
    only = [int(n) for n in args.lines.split(",")]
    lines = [line for line in json.load(open(os.path.join(root, "lines.json"), encoding="utf-8")) if line["line"] in only]

    model = load_model(DiT, MODEL_CFG, os.path.join(root, "models/espeech/espeech_tts_rlv2.pt"), vocab_file=os.path.join(root, "models/espeech/vocab.txt"))
    vocoder = load_vocoder()
    ref = json.load(open(os.path.join(root, f"refs/{args.voice}.json"), encoding="utf-8"))
    ref_audio, ref_text = preprocess_ref_audio_text(os.path.join(root, f"refs/{args.voice}.wav"), plus(ref["all"]), show_info=lambda *_: None)
    folder = os.path.join(root, "listen/espeech-py-same", args.voice, "all")
    os.makedirs(folder, exist_ok=True)

    drawn = torch.randn
    for line in lines:
        asked = []

        def given(*size, **kwargs):
            # The model's one draw: a row of 100 numbers for each frame of the reference and the line.
            frames, mels = int(size[0]), int(size[1])
            asked.append((frames, mels))
            return torch.from_numpy(noise_of(line["line"], frames * mels).reshape(frames, mels)).to(device=kwargs.get("device"), dtype=kwargs.get("dtype", torch.float32))

        torch.randn = given
        try:
            wave, rate, _ = infer_process(ref_audio, ref_text, plus(line["all"]), model, vocoder, cross_fade_duration=0.15, nfe_step=args.nfe, speed=1.0, show_info=lambda *_: None, progress=None)
        finally:
            torch.randn = drawn
        assert len(asked) == 1 and rate == 24000, (asked, rate)
        sf.write(os.path.join(folder, f"{line['line']}.wav"), wave, rate, subtype="PCM_16")
        mine, _ = sf.read(os.path.join(folder, f"{line['line']}.wav"), dtype="float32")
        print(f"line {line['line']}: {asked[0][0]} frames, {len(mine) / rate:.2f} s  {plus(line['all'])}")
        for other in args.against.split(","):
            file = os.path.join(root, "listen", other, args.voice, "all", f"{line['line']}.wav")
            if not os.path.exists(file):
                continue
            theirs, r = sf.read(file, dtype="float32")
            n = min(len(mine), len(theirs))
            a, b = mine[:n], theirs[:n]
            snr = 10 * np.log10(np.sum(a * a) / max(np.sum((a - b) ** 2), 1e-12))
            corr = float(np.corrcoef(a, b)[0, 1])
            ma, mb = mel_db(a), mel_db(b)
            print(f"    {other:18} {len(theirs)} samples against {len(mine)}; the wave: {snr:6.1f} dB above the difference, correlation {corr:.4f}; in mel bands they differ by {np.mean(np.abs(ma - mb)):.2f} dB on average")


main()
