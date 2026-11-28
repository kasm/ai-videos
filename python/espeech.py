# ESpeech-TTS-1 RL-V2 (ESpeech's, on Hugging Face: an F5-TTS model for Russian), run as its page's demo runs it:
# each word of a line that has no stress mark is given one by RUAccent, and f5-tts says the line in the voice of
# a reader's clip (voices/ru/). The tool starts this once for a command (src/espeech.ts), and the two talk in
# lines of JSON: a line to say comes on stdin, its sound goes back on stdout. Every file is read from the folders
# given, and nothing is fetched.
#   python -I -X utf8 espeech.py --model <dir> --vocoder <dir> --accents <dir> --voices <dir> --steps 48 --least 0.8
#
# Asked:    {"voice": "m1", "text": "Стари́нный замок.", "speed": 1, "seed": 7}
# Answered: {"rate": 24000, "samples": "<float32, little-endian, base64>", "said": "Стар+инный з+амок."}
#           or {"error": "why"}. Before the first: {"ready": true, "device": "cuda"}, once the models are loaded.
import argparse
import atexit
import base64
import json
import os
import shutil
import sys
import tempfile

# The answers alone go to the tool: what the libraries print goes with the errors.
answers = os.fdopen(os.dup(1), "w", encoding="utf-8", newline="\n")
os.dup2(2, 1)


def answer(what: dict) -> None:
    answers.write(json.dumps(what, ensure_ascii=False) + "\n")
    answers.flush()


ACUTE = chr(0x301)
VOWELS = "аеёиоуыэюяАЕЁИОУЫЭЮЯ"
# The model's settings, from its page.
MODEL = dict(dim=1024, depth=22, heads=16, ff_mult=2, text_dim=512, conv_layers=4)
CROSS_FADE = 0.15


def plus(text: str) -> str:
    """The tool's stress mark, an acute after the vowel, as ESpeech's and RUAccent's: a + before it."""
    out: list[str] = []
    for ch in text:
        if ch == ACUTE and out and out[-1] in VOWELS:
            out.insert(len(out) - 1, "+")
        else:
            out.append(ch)
    return "".join(out)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--model", required=True, help="the folder of espeech_tts_rlv2.pt and vocab.txt")
    p.add_argument("--vocoder", required=True, help="the folder of Vocos' config.yaml and pytorch_model.bin")
    p.add_argument("--accents", required=True, help="the folder of RUAccent's files")
    p.add_argument("--voices", required=True, help="the folder of the readers' clips and readers.json")
    p.add_argument("--steps", type=int, required=True)
    p.add_argument("--least", type=float, required=True, help="the seconds a short line is given at least; 0 for f5-tts' own")
    args = p.parse_args()

    # f5-tts keeps a voice's clip, cut to what it reads, in a file: in a folder of this run's, gone with it.
    tempfile.tempdir = tempfile.mkdtemp(prefix="ai-videos-espeech-")
    atexit.register(shutil.rmtree, tempfile.tempdir, ignore_errors=True)

    from concurrent.futures import ThreadPoolExecutor

    import soundfile
    import torch
    import torchaudio

    def load(path, *_, **__):
        """torchaudio.load, by soundfile: torchaudio reads a file with FFmpeg's libraries, which a machine may lack."""
        data, rate = soundfile.read(str(path), dtype="float32", always_2d=True)
        return torch.from_numpy(data.T.copy()), rate

    torchaudio.load = load

    from f5_tts.infer import utils_infer as f5
    from f5_tts.model import DiT
    from ruaccent import RUAccent

    # f5-tts says a long line in pieces, each on a thread of its own, so which piece draws its noise first differs
    # by run. One thread says them in order, and a line is the same in every run.
    f5.ThreadPoolExecutor = lambda: ThreadPoolExecutor(max_workers=1)

    def quiet(*_, **__):
        pass

    model = f5.load_model(DiT, MODEL, os.path.join(args.model, "espeech_tts_rlv2.pt"), vocab_file=os.path.join(args.model, "vocab.txt"))
    vocoder = f5.load_vocoder(is_local=True, local_path=args.vocoder)
    accents = RUAccent()
    accents.load(omograph_model_size="turbo3.1", use_dictionary=True, tiny_mode=False, workdir=args.accents)
    readers = json.load(open(os.path.join(args.voices, "readers.json"), encoding="utf-8"))
    voices: dict[str, tuple[str, str, float]] = {}

    def voice_of(name: str) -> tuple[str, str, float]:
        """A reader's clip and its text, as f5-tts reads them, and the seconds the clip gives a byte of text: made when the voice first speaks."""
        if name not in voices:
            if name not in readers:
                raise ValueError(f"no reader {name} in {args.voices}")
            clip, text = f5.preprocess_ref_audio_text(os.path.join(args.voices, f"{name}.wav"), plus(readers[name]["text"]), show_info=quiet)
            audio, rate = load(clip)
            voices[name] = (clip, text, audio.shape[-1] / rate / len(text.encode("utf-8")))
        return voices[name]

    def paced(said: str, speed: float, a_byte: float) -> float:
        """
        The speed a line is said at. f5-tts gives a line the time of its bytes, at the clip's pace: a line of a
        word or two («Какие?») then has a third of a second, and came out silent in half of the draws tried. One
        of under ten bytes f5-tts slows itself, to a third of the speed. Any other that would have less than
        `--least` seconds is slowed to have them.
        """
        size = len(said.encode("utf-8"))
        own = a_byte * size / speed
        return speed if size < 10 or own >= args.least else speed * own / args.least

    answer({"ready": True, "device": str(f5.device)})
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            asked = json.loads(line)
            clip, clip_text, a_byte = voice_of(asked["voice"])
            # A word the writer or the tool has marked is kept; RUAccent marks the rest, and writes a ё where one is read.
            said = accents.process_all(plus(asked["text"]))
            torch.manual_seed(int(asked["seed"]))
            wave, rate, _ = f5.infer_process(
                clip, clip_text, said, model, vocoder,
                cross_fade_duration=CROSS_FADE, nfe_step=args.steps, speed=paced(said, float(asked["speed"]), a_byte), show_info=quiet, progress=None,
            )  # fmt: skip
            if wave is None or len(wave) == 0:
                raise ValueError("the model made no sound of it")
            answer({"rate": rate, "samples": base64.b64encode(wave.astype("<f4").tobytes()).decode("ascii"), "said": said})
        except Exception as err:  # noqa: BLE001: a line that fails is answered, and the next one is waited for
            import traceback

            traceback.print_exc()
            answer({"error": f"{type(err).__name__}: {err}"})


try:
    main()
except Exception as err:  # noqa: BLE001: what stops it before it is ready is answered too
    import traceback

    traceback.print_exc()
    answer({"error": f"{type(err).__name__}: {err}"})
    sys.exit(1)
