# A trial, not part of the tool: a voice from each LibriVox reader picked (pick_clip.py's sentences, read over by
# Claude: the words as the reader says them, a ё written). Each is one sentence cut from refs/librivox/<key>.wav,
# with its text three ways, as refs/reader.json has them: with no mark, and with every word marked by RUAccent
# (in Python, as ESpeech's demo runs it), the mark being the tool's own, an acute after the vowel.
# Writes refs/<key>.wav (24 kHz, mono, 16 bits, its edges faded over 10 ms) and refs/<key>.json.
#   py-espeech/Scripts/python scripts/make_voices.py
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
os.environ.setdefault("HF_HOME", os.path.join(root, "hf"))
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

import librosa  # noqa: E402
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
from ruaccent import RUAccent  # noqa: E402

# key, from, to (seconds of refs/librivox/<key>.wav), the sentence as it is said
VOICES = [
    ("anyanov", 134.14, 141.22, "От этого они враждуют друг с другом, от этого мучаются душою, от этого боятся смерти."),
    ("kazbek", 89.87, 95.83, "Таким образом, по существу, поражение интеллигенции не обнаружило ничего нового."),
    ("vakhter", 64.41, 71.46, "Одна девица уронила невзначай веретено. Оно покатилось и упало в трещину, прямо в погреб."),
    ("myltsev", 89.63, 96.29, "Вот если бы здесь была Наталья Савишна, у неё верно бы нашлись и перчатки."),
    ("strekalov", 127.09, 134.37, "Вот народ собрался с ним воевать, а он в тёмной темнице спит да спит, ничего не знает."),
    ("sukhaya", 84.49, 91.20, "Подошла баба к возу: ни воротника, ни рыбы, и начала ругать мужа."),
    ("seregina", 84.65, 91.84, "Пошли на дорогу и решили спросить до трёх раз, кто им навстречу попадёт и что на это скажет."),
    ("sivokhina", 110.40, 118.31, "Чем больше рассматривала Маша маленького человечка, тем больше нравилось ей его доброе и ласковое лицо."),
    ("solokha", 128.68, 135.72, "Краб позволил, но только под условием, что обезьяна даст ему половину того, что она нарвёт на дереве."),
    ("sosnovskaya", 140.32, 148.09, "Выпитое вино, присутствие и весёлость Сонечки заставили меня совершенно забыть несчастное приключение мазурки."),
    ("honcharyk", 136.81, 143.52, "Дети любили крёстного также и за то, что он всегда приносил им в кармане какую-нибудь хорошенькую вещицу."),
]
ACUTE = "́"


def acute(text: str) -> str:
    """RUAccent's mark, a + before the vowel, as the tool's: an acute after it."""
    return re.sub(r"\+([аеёиоуыэюяАЕЁИОУЫЭЮЯ])", lambda m: m.group(1) + ACUTE, text)


def measured(wave: np.ndarray, rate: int) -> tuple[int, int]:
    """A voice's pitch (the median of pyin's, Hz), and how far its speech is above the clip's quietest tenth, dB."""
    f0, voiced, _ = librosa.pyin(wave, fmin=60, fmax=450, sr=rate, frame_length=2048)
    f0 = f0[voiced & ~np.isnan(f0)]
    n = int(0.02 * rate)
    db = 20 * np.log10(np.maximum(np.sqrt(np.mean(wave[: len(wave) // n * n].reshape(-1, n) ** 2, axis=1)), 1e-6))
    return int(round(float(np.median(f0)))) if len(f0) else 0, int(round(float(np.percentile(db, 90) - np.percentile(db, 10))))


accentizer = RUAccent()
accentizer.load(omograph_model_size="turbo3.1", use_dictionary=True, tiny_mode=False)
readers = json.load(open(os.path.join(root, "refs/librivox/candidates.json"), encoding="utf-8"))
whole = {key: sf.read(os.path.join(root, f"refs/librivox/{key}.wav"), dtype="float32") for key, *_ in VOICES}
for key, start, end, text in VOICES:
    wave, rate = whole[key]
    clip = wave[int(start * rate) : int(end * rate)].copy()
    fade = int(0.01 * rate)
    clip[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
    clip[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    sf.write(os.path.join(root, f"refs/{key}.wav"), clip, rate, subtype="PCM_16")
    marked = acute(accentizer.process_all(text))
    pitch, apart = measured(wave[30 * rate : 150 * rate], rate)
    who = readers[key]
    out = {
        "voice": f"LibriVox's {who['reader']}", "reader": who["reader"], "seconds": round(len(clip) / rate, 2), "pitch": pitch, "apart": apart,
        "from": f"LibriVox, {who['book']}, читает {who['reader']} (общественное достояние); {who['page']}, {who['file']}, {start}–{end} с",
        "none": text, "tool": text, "all": marked,
    }
    json.dump(out, open(os.path.join(root, f"refs/{key}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{key}: {out['seconds']} s, {pitch} Hz, {apart} dB  {marked}")

# The reader heard first, measured the same way.
ref_file = os.path.join(root, "refs/reader.json")
ref = json.load(open(ref_file, encoding="utf-8"))
if "pitch" not in ref:
    wave, rate = sf.read(os.path.join(root, "refs/librivox/first150.wav"), dtype="float32")
    if wave.ndim > 1:
        wave = wave.mean(axis=1)
    ref["pitch"], ref["apart"] = measured(wave[30 * rate : 150 * rate], rate)
    ref["reader"] = "tovarisch"
    json.dump(ref, open(ref_file, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"reader: {ref['pitch']} Hz, {ref['apart']} dB")
