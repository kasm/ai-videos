# A trial, not part of the tool: where the ONNX graphs of ESpeech (onnx/espeech/nfe48) part from f5-tts in Python.
# espeech_same_noise.py found the two nearly, not wholly, the same sound from the same noise. Here one line is said in
# Python, from Node's noise, and what the model is given and gives at each stage is kept; the ONNX graphs are then run
# on the same things, on the CPU, and each stage compared:
#   the reference as a mel spectrogram; the text's embedding; one step of the sampling; the sound from the last mel.
#   py-espeech/Scripts/python scripts/espeech_stages.py [--line 58] [--nfe 48]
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
import onnxruntime as ort  # noqa: E402
import soundfile as sf  # noqa: E402
import torch  # noqa: E402
import torchaudio  # noqa: E402

sys.path.insert(0, here)


def load_wav(path, *_, **__):
    data, rate = sf.read(str(path), dtype="float32", always_2d=True)
    return torch.from_numpy(data.T.copy()), rate


torchaudio.load = load_wav

from f5_tts.infer.utils_infer import infer_process, load_model, load_vocoder  # noqa: E402
from f5_tts.model import DiT  # noqa: E402

MODEL_CFG = dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4)
M = np.uint64(0xFFFFFFFF)


def noise_of(seed: int, length: int) -> np.ndarray:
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


def near(name: str, mine: np.ndarray, theirs: np.ndarray) -> None:
    """How far two arrays of one shape are: the difference's size beside the thing's own."""
    if mine.shape != theirs.shape:
        print(f"  {name}: shapes {mine.shape} (Python) and {theirs.shape} (ONNX)")
        n = tuple(slice(0, min(a, b)) for a, b in zip(mine.shape, theirs.shape))
        mine, theirs = mine[n], theirs[n]
    diff = np.abs(mine - theirs)
    scale = float(np.sqrt(np.mean(mine * mine)))
    print(f"  {name}: its size {scale:.4f}; the difference {float(np.sqrt(np.mean(diff * diff))):.5f} (rms), {float(diff.max()):.4f} at most; {20 * np.log10(max(float(np.sqrt(np.mean(diff * diff))), 1e-12) / max(scale, 1e-12)):.1f} dB beside it")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--voice", default="reader")
    p.add_argument("--line", type=int, default=58)
    p.add_argument("--nfe", type=int, default=48)
    args = p.parse_args()
    expected = json.load(open(os.path.join(root, f"onnx/espeech/expected-{args.voice}.json"), encoding="utf-8"))
    row = expected["lines"][str(args.line)]
    ref_file = os.path.join(root, expected["wav"])

    model = load_model(DiT, MODEL_CFG, os.path.join(root, "models/espeech/espeech_tts_rlv2.pt"), vocab_file=os.path.join(root, "models/espeech/vocab.txt"))
    vocoder = load_vocoder()
    kept: dict[str, list] = {"mel": [], "text": [], "step": [], "last": []}
    model.mel_spec.register_forward_hook(lambda _m, _i, out: kept["mel"].append(out.detach().float().cpu().numpy()))
    model.transformer.text_embed.register_forward_hook(lambda _m, _i, out: kept["text"].append(out.detach().float().cpu().numpy()))
    model.transformer.register_forward_hook(lambda _m, _i, kw, out: kept["step"].append((kw["x"].detach().float().cpu().numpy(), out.detach().float().cpu().numpy())) if not kept["step"] else None, with_kwargs=True)
    decode = vocoder.decode

    def decoding(mel, *a, **k):
        kept["last"].append(mel.detach().float().cpu().numpy())
        return decode(mel, *a, **k)

    vocoder.decode = decoding
    drawn = torch.randn
    torch.randn = lambda *size, **kw: torch.from_numpy(noise_of(args.line, int(size[0]) * int(size[1])).reshape(int(size[0]), int(size[1]))).to(device=kw.get("device"), dtype=kw.get("dtype", torch.float32))
    try:
        # The reference's text as it is in expected.json has its last space already; infer_process would add none more.
        wave, rate, _ = infer_process(ref_file, expected["ref_text"].rstrip(" ") + " ", row["text"], model, vocoder, cross_fade_duration=0.15, nfe_step=args.nfe, speed=1.0, show_info=lambda *_: None, progress=None)
    finally:
        torch.randn = drawn
    mel = kept["mel"][0].transpose(0, 2, 1)  # [1, frames, 100]
    x0, pred = kept["step"][0]
    frames = x0.shape[1]
    print(f"line {args.line}: Python: the reference's mel {mel.shape}, the text's embeddings {[t.shape for t in kept['text'][:2]]}, the noise {x0.shape}, the last mel {kept['last'][0].shape}, the wave {wave.shape}")

    folder = os.path.join(root, f"onnx/espeech/nfe{args.nfe}")
    so = ort.SessionOptions()
    so.log_severity_level = 3
    pre = ort.InferenceSession(os.path.join(folder, "F5_Preprocess.onnx"), so, providers=["CPUExecutionProvider"])
    audio, sr = sf.read(ref_file, dtype="float32")
    ready = dict(zip([o.name for o in pre.get_outputs()], pre.run(None, {"audio": audio.reshape(1, 1, -1), "text_ids": np.array([row["ids"]], dtype=np.int32), "max_duration": np.array([frames], dtype=np.int64)})))
    print(f"ONNX: the reference's length {ready['ref_signal_len']}, its loudness's scale {ready['rms_scale']}, cat_mel_text {ready['cat_mel_text'].shape}")
    onnx_mel = ready["cat_mel_text"][:, :, :100]
    near("the reference's mel (its frames alone)", mel[:, : mel.shape[1]], onnx_mel[:, : mel.shape[1]])
    print(f"    after the reference the ONNX mel is {'all zero' if not np.any(onnx_mel[:, mel.shape[1]:]) else 'NOT zero'}; Python's reference has {mel.shape[1]} frames")
    near("the text's embedding", kept["text"][0], ready["cat_mel_text"][:, :, 100:])
    near("the text's embedding, the text dropped", kept["text"][1], ready["cat_mel_text_drop"][:, :, 100:])

    tr = ort.InferenceSession(os.path.join(folder, "F5_Transformer.onnx"), so, providers=["CPUExecutionProvider"])
    got = tr.run(None, {"noise": x0[:1], "rope_cos": ready["rope_cos"], "rope_sin": ready["rope_sin"], "cat_mel_text": ready["cat_mel_text"], "cat_mel_text_drop": ready["cat_mel_text_drop"], "time_step": np.array([0], dtype=np.int32)})[0]
    t = np.linspace(0, 1, args.nfe + 1)
    t = t - (np.cos(np.pi / 2 * t) - 1 + t)
    velocity = pred[:1] + (pred[:1] - pred[1:]) * 2.0
    near("the first step's velocity", velocity, (got - x0[:1]) / (t[1] - t[0]))
    near("  of it, the reference's frames", velocity[:, : mel.shape[1]], ((got - x0[:1]) / (t[1] - t[0]))[:, : mel.shape[1]])
    near("  of it, the line's frames", velocity[:, mel.shape[1]:], ((got - x0[:1]) / (t[1] - t[0]))[:, mel.shape[1]:])

    dec = ort.InferenceSession(os.path.join(folder, "F5_Decode.onnx"), so, providers=["CPUExecutionProvider"])
    last = kept["last"][0].transpose(0, 2, 1)  # [1, the line's frames, 100], the reference cut off already
    ref_len = int(np.asarray(ready["ref_signal_len"]).reshape(-1)[0])
    whole = np.concatenate([np.zeros((1, ref_len, 100), dtype=np.float32), last], axis=1)
    sound = dec.run(None, {"denoised": whole, "ref_signal_len": ready["ref_signal_len"], "rms_scale": ready["rms_scale"], "ref_mel_tail": ready["ref_mel_tail"]})[0].reshape(-1)
    print(f"the sound from Python's last mel: Python {wave.shape[0]} samples, ONNX {sound.shape[0]}")
    near("the sound", np.asarray(wave, dtype=np.float32), sound[: wave.shape[0]])
    tail = sound[wave.shape[0]:]
    if tail.size:
        print(f"    ONNX's {tail.size} samples more, at the end: rms {float(np.sqrt(np.mean(tail * tail))):.5f}, {float(np.abs(tail).max()):.4f} at most; the whole sound's rms {float(np.sqrt(np.mean(sound * sound))):.4f}")
    near("  the last mel's first frame beside the reference's last (ONNX puts that one in)", last[:, 0], ready["ref_mel_tail"][:, 0])


main()
