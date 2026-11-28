# A trial, not part of the tool: sentences of each reader (reader_words.py) that would make a voice: 5 to 9.5 s long,
# after the recording's opening words, with silence before and after to cut in, and no Latin letter or digit. For
# each it says where to cut (the silence's edges, found in the sound, as Whisper's times are a fifth of a second
# off), the voice's pitch (the median of pyin's, Hz: under about 160 a low voice, over it a high one) and how far
# the speech is above the recording's noise (dB, from the quietest tenth of its 20 ms frames).
#   py-qwen/Scripts/python scripts/pick_clip.py [key ...]        the three best of each reader
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
folder = os.path.join(root, "refs/librivox")

import librosa  # noqa: E402
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402

FRAME = 0.01


def frames_db(wave: np.ndarray, rate: int) -> np.ndarray:
    n = int(FRAME * rate)
    k = len(wave) // n
    return 20 * np.log10(np.maximum(np.sqrt(np.mean(wave[: k * n].reshape(k, n) ** 2, axis=1)), 1e-6))


def silence(db: np.ndarray, quiet: float, a: float, b: float):
    """The longest quiet stretch between two moments, as (from, to) seconds, or None."""
    lo, hi = max(0, int(a / FRAME)), min(len(db), int(b / FRAME) + 1)
    best, start = None, None
    for i in range(lo, hi + 1):
        q = i < hi and db[i] < quiet
        if q and start is None:
            start = i
        if not q and start is not None:
            if best is None or i - start > best[1] - best[0]:
                best = (start, i)
            start = None
    return None if best is None else (best[0] * FRAME, best[1] * FRAME)


def candidates(key: str):
    words = json.load(open(os.path.join(folder, f"{key}.words.json"), encoding="utf-8"))
    wave, rate = sf.read(os.path.join(folder, f"{key}.wav"), dtype="float32")
    db = frames_db(wave, rate)
    speech = float(np.percentile(db, 90))
    floor = float(np.percentile(db, 10))
    quiet = max(floor + 8, speech - 32)
    ends = [i for i, w in enumerate(words) if re.search(r"[.!?…]$", w[2])]
    found = []
    for a, first_end in enumerate(ends[:-1]):
        for last in ends[a + 1 : a + 4]:
            first = first_end + 1
            start, end = words[first][0], words[last][1]
            text = " ".join(w[2] for w in words[first : last + 1])
            if start < 30 or last + 1 >= len(words) or not 5.0 <= end - start <= 9.5:
                continue
            if re.search(r"[A-Za-z0-9]", text) or text.count(" ") < 7:
                continue
            before = silence(db, quiet, words[first - 1][1] - 0.25, start + 0.2)
            after = silence(db, quiet, end - 0.2, words[last + 1][0] + 0.25)
            if not before or not after or before[1] - before[0] < 0.15 or after[1] - after[0] < 0.2:
                continue
            cut = (max(before[0], before[1] - 0.1), min(after[1], after[0] + 0.15))
            if not 4.5 <= cut[1] - cut[0] <= 10:
                continue
            talk = len(re.findall(r"[—–«»\"]|\s-\s", text))
            score = -abs((cut[1] - cut[0]) - 7.3) - 1.5 * talk + min(before[1] - before[0], 0.6) + min(after[1] - after[0], 0.6) - 0.6 * (last != ends[a + 1])
            found.append((score, cut, text, before, after))
    found.sort(key=lambda f: -f[0])
    return wave, rate, speech, floor, found


def pitch(wave: np.ndarray, rate: int) -> float:
    f0, voiced, _ = librosa.pyin(wave, fmin=60, fmax=450, sr=rate, frame_length=2048)
    f0 = f0[voiced & ~np.isnan(f0)]
    return float(np.median(f0)) if len(f0) else 0.0


def main() -> None:
    keys = sys.argv[1:] or list(json.load(open(os.path.join(folder, "candidates.json"), encoding="utf-8")))
    for key in keys:
        wave, rate, speech, floor, found = candidates(key)
        whole = pitch(wave[30 * rate : 90 * rate], rate)
        print(f"== {key}: pitch {whole:.0f} Hz; speech {speech:.0f} dB, noise {floor:.0f} dB: {speech - floor:.0f} dB apart; {len(found)} sentences fit")
        for score, cut, text, before, after in found[:3]:
            print(f"   {cut[0]:7.2f} to {cut[1]:7.2f} ({cut[1] - cut[0]:.1f} s; silence {before[1] - before[0]:.2f} s before, {after[1] - after[0]:.2f} s after; {score:.1f})  {text}")


main()
