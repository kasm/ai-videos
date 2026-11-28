# A measure, not part of the tool: the GPU memory the Qwen fine-tune takes, loaded and saying lines.
#   <python> vram_qwen.py <model dir> <voices dir> [wait seconds]
import json
import os
import sys
import time

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
sys.stdout.reconfigure(encoding="utf-8")

import torch
from qwen_tts import Qwen3TTSModel

ACUTE = chr(0x301)
model_dir, voices_dir = sys.argv[1], sys.argv[2]
wait = float(sys.argv[3]) if len(sys.argv) > 3 else 0


def mem(what: str) -> None:
    gb = 1024**3
    print(f"{what}: allocated {torch.cuda.memory_allocated() / gb:.2f} GB, peak {torch.cuda.max_memory_allocated() / gb:.2f}, reserved {torch.cuda.memory_reserved() / gb:.2f}, peak reserved {torch.cuda.max_memory_reserved() / gb:.2f}", flush=True)


began = time.perf_counter()
tts = Qwen3TTSModel.from_pretrained(model_dir, device_map="cuda:0", dtype=torch.bfloat16)
print(f"loaded in {time.perf_counter() - began:.1f} s", flush=True)
mem("loaded")
readers = json.load(open(os.path.join(voices_dir, "readers.json"), encoding="utf-8"))
prompt = tts.create_voice_clone_prompt(ref_audio=os.path.join(voices_dir, "m3.wav"), ref_text=readers["m3"]["text"].replace(ACUTE, ""))[0]
mem("voice made")
lines = [
    "Какие?",
    "А я вот работаю начальником отдела.",
    "Улица возле магазина. Встречаются два бывших одноклассника. Они давно не виделись, и каждый хочет показать другому, как многого он добился в жизни, хотя на самом деле оба живут обыкновенно, как все, и оба это хорошо знают.",
]
if wait:
    time.sleep(wait)
for n, text in enumerate(lines):
    torch.manual_seed(n)
    began = time.perf_counter()
    wavs, rate = tts.generate_voice_clone(text=text, language="Russian", voice_clone_prompt=[prompt])
    torch.cuda.synchronize()
    print(f"{len(text)} letters: {time.perf_counter() - began:.1f} s for {len(wavs[0]) / rate:.1f} s", flush=True)
    mem("  after")
