# A trial, not part of the tool, and NOT RUN YET (2026-11-28): ESpeech-TTS-1 RL-V2 as one GGUF file for CrispASR's
# `f5-tts` backend. Nobody publishes it so; CrispASR's own converter (pages/crispasr/convert-f5-tts-to-gguf.py, MIT)
# reads F5-TTS's weights as safetensors, named `ema_model.transformer.…`, and Vocos's as its `pytorch_model.bin`.
# ESpeech's checkpoint holds the same names under `ema_model_state_dict`, in 32-bit floats, and its vocabulary has
# F5-TTS's 2545 rows, so the converter's own numbers fit as they are.
#   1. py-espeech/Scripts/python -m pip install gguf
#   2. py-espeech/Scripts/python scripts/convert-espeech.py
#      -> gguf/espeech-ema.safetensors, then gguf/espeech-tts-1-rl-v2-f16.gguf (about 1 GB)
import os
import subprocess
import sys

import torch
from huggingface_hub import snapshot_download
from safetensors.torch import save_file

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
out = os.path.join(root, "gguf")
os.makedirs(out, exist_ok=True)

ema = os.path.join(out, "espeech-ema.safetensors")
if not os.path.exists(ema):
    ck = torch.load(os.path.join(root, "models/espeech/espeech_tts_rlv2.pt"), map_location="cpu", weights_only=True)
    save_file({k: v.contiguous() for k, v in ck["ema_model_state_dict"].items() if hasattr(v, "shape")}, ema)

# Vocos, as f5-tts fetched it when ESpeech ran in Python: already in this trial's Hugging Face cache.
vocos = snapshot_download("charactr/vocos-mel-24khz", local_files_only=True)
sys.exit(subprocess.call([sys.executable, os.path.join(root, "pages/crispasr/convert-f5-tts-to-gguf.py"), "--safetensors", ema, "--vocos-dir", vocos,
                          "--vocab", os.path.join(root, "models/espeech/vocab.txt"), "--output", os.path.join(out, "espeech-tts-1-rl-v2-f16.gguf")]))
