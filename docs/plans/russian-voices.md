# Plan: two more Russian voices

## Now

- Plan written 2026-11-28, at the user's ask, their yes that day.
  Next: step 1.
- Python: the user's yes that day, for step 1 alone, in a folder git
  ignores. The tool gets none.
- Found that day on the models' own pages. Nothing was run or heard.
  - **ESpeech-TTS-1 RL-V2** (Hugging Face `ESpeech/ESpeech-TTS-1_RL-V2`;
    August 2025; 2.7 GB, a `.pt` and a `vocab.txt`): an F5-TTS model,
    Russian. Its licence tag is Apache-2.0; F5-TTS's own base weights
    are CC-BY-NC, and its page does not say whether it began from them.
  - **The Qwen3-TTS stress fine-tune** (Hugging Face
    `siriusfreak/qwen3-tts-12hz-1.7b-ru-stress-cf`; October 2026;
    3.86 GB): Qwen3-TTS 1.7B Base, taught to follow a stress mark.
    Apache-2.0; its page warns that part of its training text declares
    no licence.
  - **A voice,** for both, is a recording of a few seconds with its
    text. Neither has voices of its own, and neither sets an emotion
    but by that recording.
  - **Stress.** ESpeech reads a `+` before the stressed vowel, and its
    demo marks every word, by RUAccent. The fine-tune reads the tool's
    own mark, an acute after the vowel, on "only what matters, or every
    word"; its page says it follows 96 % of the marks that go against
    the dictionary, and the base model 17 %.
  - **With no Python.** Both are published for Python. ESpeech may run
    by CrispASR (GitHub `CrispStrobe/CrispASR`, MIT: a C++ program with
    Windows builds and an `f5-tts` backend), from the model as
    `antonsuslyaev/espeech-whisper-native-runtime` publishes it (GGUF,
    its vocoder inside). The fine-tune may run by qwentts.cpp (GitHub
    `ServeurpersoCom/qwentts.cpp`, MIT, C++; a fixed seed gives the
    same bytes), once its weights are converted by that project's
    `convert.py`, which is Python. No page shows either pair working.
  - **Others' tests.** ESpeech said 6 of 6 lines word for word (GitHub
    `meshoklv/ru-speech-bench`, September 2026), and was rated 4.5 of 5
    for naturalness (tekkix.com's overview, February 2026). The
    fine-tune has its author's numbers alone.


## Goal

A character of a Russian video, or its narrator, may have a voice of
ESpeech-TTS-1 RL-V2 or of the Qwen3-TTS stress fine-tune, named as any
voice is. The tool says its lines offline after `setup`, with their
stress marks, the writer's and the tool's. The tool stays without
Python: each engine runs in Node, or is a program the tool starts, as it
starts ffmpeg. Supertonic's Russian voices stay, and every video made
today makes the same.

**Out of scope:** Ukrainian and English; an emotion set for a line
(both models take theirs from the voice's recording alone); a project's
own recordings as voices; another voice for a new Russian video than
Supertonic's; a cloud voice.


## Steps (one session each)

### 1. Hear both, and find how each runs

Each model says the said lines of `cartoons/videos/m4-ru.yaml`, the
video whose wrong and spoiled words the user knows, three ways: with no
mark, with the tool's marks, and with every word marked; beside
Supertonic's as they are today. Each in two voices: one made from a
line Supertonic says, one from an open recording of a reader. First as
its authors run it, in Python, in a folder git ignores; then by a
program with no Python (see `## Now`). `Effort: xhigh`. **Done when:**
the user has heard them and said, for each model, whether the tool gets
it; and `## Now` names, for each one kept: the program that runs it
with no Python, heard to say what the authors' way says, or that there
is none; its files, their size and licence; which marks it is given;
what its voices are; how long a line takes on this machine; and whether
two runs of a line give the same bytes. No other file of the repo has
changed.

### 2. Speak in ESpeech (the tool)

A third engine behind the existing `TtsProvider`, run as step 1 found.
`setup` fetches what it needs, pinned and checked; every other command
checks that it is there; its voices join the voice table as Russian
ones; a line goes to it with the marks step 1 picked. `Effort: xhigh`.
**Done when:** after `npm run video -- setup`, `npm run video -- voices`
with the network off writes a sample of each new voice, which the user
hears; `make` of `m4-ru`, a character given one of them, says that
character's lines in it, and made again takes them from the cache;
`make cartoons/videos/hello.yaml` takes its voices from the cache;
`npm test` and `npm run typecheck` pass.

### 3. Speak in the Qwen3-TTS fine-tune (the tool)

The same for the second model: a fourth engine, run as step 1 found.
`Effort: xhigh`. **Done when:** as step 2, for its voices.

A model the user drops in step 1, or one with no way to run without
Python, has no step: the plan stops there for the user's word. If a
model must have every word marked, the tool needs RUAccent's dictionary
and its network of letters (365 MB, left out today): a step to add
then, with the user's yes.
