# A measure, not part of the tool: the GPU memory ESpeech takes, loaded and saying lines, as python/espeech.py runs it.
#   <python> vram_espeech.py <model dir> <vocoder dir> <voices dir> [wait seconds]
import json
import os
import sys
import tempfile
import time

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
sys.stdout.reconfigure(encoding="utf-8")
tempfile.tempdir = tempfile.mkdtemp(prefix="vram-espeech-")

import soundfile
import torch
import torchaudio


def load(path, *_, **__):
    data, rate = soundfile.read(str(path), dtype="float32", always_2d=True)
    return torch.from_numpy(data.T.copy()), rate


torchaudio.load = load

from f5_tts.infer import utils_infer as f5
from f5_tts.model import DiT

ACUTE = chr(0x301)
model_dir, vocoder_dir, voices_dir = sys.argv[1], sys.argv[2], sys.argv[3]
wait = float(sys.argv[4]) if len(sys.argv) > 4 else 0


def mem(what: str) -> None:
    gb = 1024**3
    print(f"{what}: allocated {torch.cuda.memory_allocated() / gb:.2f} GB, peak {torch.cuda.max_memory_allocated() / gb:.2f}, reserved {torch.cuda.memory_reserved() / gb:.2f}, peak reserved {torch.cuda.max_memory_reserved() / gb:.2f}", flush=True)


def quiet(*_, **__):
    pass


began = time.perf_counter()
model = f5.load_model(DiT, dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4), os.path.join(model_dir, "espeech_tts_rlv2.pt"), vocab_file=os.path.join(model_dir, "vocab.txt"))
vocoder = f5.load_vocoder(is_local=True, local_path=vocoder_dir)
print(f"loaded in {time.perf_counter() - began:.1f} s", flush=True)
mem("loaded")
readers = json.load(open(os.path.join(voices_dir, "readers.json"), encoding="utf-8"))
clip, text = f5.preprocess_ref_audio_text(os.path.join(voices_dir, "m3.wav"), readers["m3"]["text"].replace(ACUTE, ""), show_info=quiet)
lines = [
    "Как+ие?",
    "А +я в+от раб+отаю нач+альником отд+ела.",
    "+Улица в+озле магаз+ина. Встреч+аются дв+а б+ывших однокл+ассника. Он+и давн+о не в+иделись, и к+аждый х+очет показ+ать друг+ому, как мн+огого +он доб+ился в ж+изни, хот+я на с+амом д+еле +оба жив+ут обыкнов+енно, как вс+е, и +оба +это хорош+о зн+ают.",
]
if wait:
    time.sleep(wait)
for n, said in enumerate(lines):
    torch.manual_seed(n)
    began = time.perf_counter()
    wave, rate, _ = f5.infer_process(clip, text, said, model, vocoder, cross_fade_duration=0.15, nfe_step=48, speed=1, show_info=quiet, progress=None)
    torch.cuda.synchronize()
    print(f"{len(said)} letters: {time.perf_counter() - began:.1f} s for {len(wave) / rate:.1f} s", flush=True)
    mem("  after")
