# What the tool's two programs of Python share (espeech.py, qwen.py), each a model that says a line in a reader's
# voice: the talk with the tool, which starts one for a command (src/python.ts, Worker), and a line's stress marks,
# by RUAccent. A program imports this first: from then on the tool gets its answers alone, and what a library
# prints goes with the errors.
#
# Asked, a line of JSON on stdin:   {"voice": "m1", "text": "Стари́нный замок.", "seed": 7}
# Answered, a line on stdout:       {"rate": 24000, "samples": "<float32, little-endian, base64>", "said": "..."}
#                                   or {"error": "why"}. Before the first: {"ready": true, "device": "cuda"}, once
#                                   the models are loaded.
import base64
import json
import os
import sys
import traceback

# The answers alone go to the tool: what the libraries print goes with the errors.
answers = os.fdopen(os.dup(1), "w", encoding="utf-8", newline="\n")
os.dup2(2, 1)


def answer(what: dict) -> None:
    answers.write(json.dumps(what, ensure_ascii=False) + "\n")
    answers.flush()


ACUTE = chr(0x301)
VOWELS = "аеёиоуыэюяАЕЁИОУЫЭЮЯ"


def plus(text: str) -> str:
    """The tool's stress mark, an acute after the vowel, as RUAccent's: a + before it."""
    out: list[str] = []
    for ch in text:
        if ch == ACUTE and out and out[-1] in VOWELS:
            out.insert(len(out) - 1, "+")
        else:
            out.append(ch)
    return "".join(out)


def accents_in(folder: str):
    """
    RUAccent, as ESpeech's demo loads it, its files read from the folder. Its `process_all` gives each word of a
    line that has no + its mark, keeps a word that has one, and writes a ё where one is read.
    """
    from ruaccent import RUAccent

    accents = RUAccent()
    accents.load(omograph_model_size="turbo3.1", use_dictionary=True, tiny_mode=False, workdir=folder)
    return accents


def serve(device: str, say) -> None:
    """
    Says that the program is ready, and where it runs; then answers each line asked with what `say` makes of it:
    its wave, the wave's rate, and the text as the model was given it. A line that fails is answered with why,
    and the next one is waited for. A wave with nothing in it is answered as it is: the tool has it said again.
    """
    answer({"ready": True, "device": device})
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            wave, rate, said = say(json.loads(line))
            samples = b"" if wave is None else wave.astype("<f4").tobytes()
            answer({"rate": int(rate), "samples": base64.b64encode(samples).decode("ascii"), "said": said})
        except Exception as err:  # noqa: BLE001
            traceback.print_exc()
            answer({"error": f"{type(err).__name__}: {err}"})


def run(main) -> None:
    """A program's whole: what stops it before it is ready is answered too."""
    try:
        main()
    except Exception as err:  # noqa: BLE001
        traceback.print_exc()
        answer({"error": f"{type(err).__name__}: {err}"})
        sys.exit(1)
