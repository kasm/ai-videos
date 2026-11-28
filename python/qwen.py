# The Qwen3-TTS stress fine-tune (siriusfreak's, on Hugging Face: Qwen3-TTS 1.7B Base, taught to follow a stress
# mark), run as its page runs it: by qwen-tts, in the voice of a reader's clip (voices/ru/) given with its text,
# in bfloat16 on the GPU. Each word of a line that has no stress mark is given one by RUAccent, and the marks go
# to the model as the tool writes them, an acute after the vowel. A word of one vowel, or with ё, has none, as in
# the model's training, and the clip's text has none. The tool starts this once for a command (src/qwen.ts), and
# the two talk in lines of JSON, as reader_voice.py says. Every file is read from the folders given, and nothing
# is fetched.
#   python -I -B -X utf8 qwen.py --model <dir> --accents <dir> --voices <dir>
#
# Asked: {"voice": "m1", "text": "Стари́нный замок.", "seed": 7}; it says "Стари́нный за́мок."
import argparse
import json
import os
import re
import sys

# Run with -I, Python does not look beside a program: what the tool's two share is there.
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from reader_voice import ACUTE, VOWELS, accents_in, plus, run, serve  # noqa: E402

WORD = re.compile(f"[А-Яа-яЁё{ACUTE}]+")
MARK = re.compile(rf"\+([{VOWELS}])")
# «-нибудь» and «-либо» have no stress of their own (кто́-нибудь, что́-либо). RUAccent marks some of them, in
# place of the word's own stress or beside it, even where the line has the word marked.
PARTICLE = re.compile(r"-(ниб\+удь|л\+ибо)(?![а-яё])", re.IGNORECASE)


def acute(text: str) -> str:
    """RUAccent's mark, a + before the vowel, as the tool's and the model's: an acute after it."""
    return MARK.sub(lambda m: m.group(1) + ACUTE, text)


def as_trained(text: str) -> str:
    """Every mark but those the model never saw: on a word of one vowel, or with ё."""

    def one(m: re.Match) -> str:
        word = m.group(0)
        bare = word.replace(ACUTE, "").lower()
        return word.replace(ACUTE, "") if "ё" in bare or sum(ch in VOWELS for ch in bare) < 2 else word

    return WORD.sub(one, text)


def marked(text: str) -> str:
    """A line as RUAccent marked it, as the model is given it: no mark on the two particles, the rest as the tool's marks, those the model was trained with."""
    return as_trained(acute(PARTICLE.sub(lambda m: m.group(0).replace("+", ""), text)))


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True, help="the folder of the model's files, its speech_tokenizer/ in it")
    p.add_argument("--accents", required=True, help="the folder of RUAccent's files")
    p.add_argument("--voices", required=True, help="the folder of the readers' clips and readers.json")
    args = p.parse_args()

    import numpy as np
    import torch
    from qwen_tts import Qwen3TTSModel

    gpu = torch.cuda.is_available()
    tts = Qwen3TTSModel.from_pretrained(args.model, device_map="cuda:0" if gpu else "cpu", dtype=torch.bfloat16 if gpu else torch.float32)
    accents = accents_in(args.accents)
    readers = json.load(open(os.path.join(args.voices, "readers.json"), encoding="utf-8"))
    voices: dict = {}

    def voice_of(name: str):
        """A reader's voice as the model takes it, from the clip and its text with no mark: made when the voice first speaks."""
        if name not in voices:
            if name not in readers:
                raise ValueError(f"no reader {name} in {args.voices}")
            voices[name] = tts.create_voice_clone_prompt(ref_audio=os.path.join(args.voices, f"{name}.wav"), ref_text=readers[name]["text"].replace(ACUTE, ""))[0]
        return voices[name]

    def say(asked: dict):
        voice = voice_of(asked["voice"])
        # A word the writer or the tool has marked is kept; RUAccent marks the rest, and writes a ё where one is read.
        said = marked(accents.process_all(plus(asked["text"])))
        torch.manual_seed(int(asked["seed"]))
        waves, rate = tts.generate_voice_clone(text=said, language="Russian", voice_clone_prompt=[voice])
        return np.asarray(waves[0], dtype=np.float32), rate, said

    serve("cuda" if gpu else "cpu", say)


if __name__ == "__main__":
    run(main)
