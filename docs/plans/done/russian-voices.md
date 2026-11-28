# Plan: two more Russian voices

## Now

- Plan written 2026-11-28, at the user's ask, their yes that day.
  **All three steps are done**, the last on 2026-11-29, and the plan
  was closed that day, on the user's word. Open: neither model was
  tried on the CPU, nor `setup` on a machine without Python 3.12
  (below).
- The trial's folder, `out/russian-voices/`, which the notes below
  name, was deleted that day, on the user's word: 14 GB. Its scripts,
  and how to make it again, are in `russian-voices-trial/`, beside this
  plan; none of its recordings, pages or logs is kept.
- Python: the user's yes that day, twice. First for step 1's trial, in
  a folder git ignores. Then, having heard both ways, for these two
  voices in the tool: each model is run as its authors run it, and the
  rest of the tool stays without Python (see Goal).
- The models, from their own pages:
  - **ESpeech-TTS-1 RL-V2** (Hugging Face `ESpeech/ESpeech-TTS-1_RL-V2`;
    August 2025): an F5-TTS model, Russian. Its licence tag is
    Apache-2.0; F5-TTS's own base weights are CC-BY-NC, and its page
    does not say whether it began from them.
  - **The Qwen3-TTS stress fine-tune** (Hugging Face
    `siriusfreak/qwen3-tts-12hz-1.7b-ru-stress-cf`; October 2026):
    Qwen3-TTS 1.7B Base, taught to follow a stress mark. Apache-2.0;
    its page warns that part of its training text declares no licence.
  - **A voice,** for both, is a recording of a few seconds with its
    text. Neither has voices of its own, and neither sets an emotion
    but by that recording.
  - **Stress.** ESpeech reads a `+` before the stressed vowel, and its
    demo marks every word, by RUAccent. The fine-tune reads the tool's
    own mark, an acute after the vowel, on "only what matters, or every
    word"; its page says it follows 96 % of the marks that go against
    the dictionary, and the base model 17 %.
  - **Others' tests.** ESpeech said 6 of 6 lines word for word (GitHub
    `meshoklv/ru-speech-bench`, September 2026), and was rated 4.5 of 5
    for naturalness (tekkix.com's overview, February 2026). The
    fine-tune has its author's numbers alone.
- Step 1, 2026-11-28, on the user's word that day: both models are
  kept, each run by Python and given every word marked, and their
  voices are made from LibriVox readers' recordings.
  - How. Each model said the 51 said lines of `m4-ru` in Python, as its
    page runs it, on this machine's GPU (RTX 3050, 8 GB): with no mark,
    with the tool's marks, and with every word marked by RUAccent. Each
    in a voice made from a line Supertonic's `ru_m1` says, and in one
    made from a sentence of LibriVox's «Дворянское гнездо», read by
    "tovarisch" (public domain). The page the user listened by, the
    scripts and the downloads (14 GB) were in `out/russian-voices/`.
  - Hints, not an ear's: Whisper judged each recording's words, and the
    fine-tune's own stress detector its stresses (wrong on about 2
    words of 100). Lines with other words, of 51, and words stressed
    elsewhere than RUAccent marks, of 149: Supertonic today 0 and 4.
    ESpeech with no mark 8 to 9 and 20 to 27, with the tool's marks 7
    to 8 and 16 to 24, with every word 3 to 4 and 1 to 2. The fine-tune
    with no mark 2 to 3 and 3, with the tool's marks 2 and 1 to 3, with
    every word 1 to 2 and none.
  - Both lose or garble some very short lines («Ты?!», «Какие?», «И
    что?»): by another draw of the noise the same line may be whole.
    RUAccent marks «как-нибу́дь», which is wrong: the fine-tune follows
    it, ESpeech does not.
  - A line lasts longer than Supertonic's: ESpeech's 1.13 times in the
    Supertonic-made voice and 1.34 in the reader's (its pace is the
    recording's), the fine-tune's 1.27 and 1.55.
  - **Python here:** 3.12.6, with the machine's own torch 2.12.0 for
    CUDA 12.6, and over it an environment for each model, as the two
    ask for different `transformers`: `f5-tts` 1.2.0 with `ruaccent`
    1.6.0 and `vocos` 0.1.0; `qwen-tts` 0.1.1. Both ran on the GPU;
    neither was tried on the CPU. This machine's torchaudio reads no
    file (its torchcodec lacks FFmpeg's DLLs): the trial reads a WAV
    by `soundfile`.
  - **ESpeech-TTS-1 RL-V2.**
    - Files: `espeech_tts_rlv2.pt`, 2.70 GB (the weights twice, in 32
      bits; one half is used), and `vocab.txt`, F5-TTS's own 2545 rows;
      licence tag Apache-2.0; revision `f582b6e5`. Its vocoder, Vocos
      (`charactr/vocos-mel-24khz`, 54 MB, MIT). RUAccent's own files,
      501 MB as its package fetched them (MIT).
    - Marks: every word, a `+` before the vowel, as RUAccent gives them
      (a word with ё has none). RUAccent ran in Python, as the model's
      demo runs it; the word-stress trial's port of it to Node marks
      the 51 lines the same.
    - A line takes 5 s (median; 48 steps, the demo's own), and the
      model's loading 3 s. Five lines said twice, by one seed: the same
      bytes.
  - **The Qwen3-TTS stress fine-tune.**
    - Files: `model.safetensors`, 3.86 GB, and its `speech_tokenizer`,
      0.68 GB, with their small configs: 4.5 GB. Apache-2.0, revision
      `c16b3af3`; its page's warning stands.
    - Marks: every word, by the tool's own mark, the acute: the user
      heard that as the better (the page's column 13 over 12, the
      tool's marks). The voice's text has none, as in the model's
      training, which also marked no word of one vowel and none with ё.
    - A line takes 2.9 s (median), in bfloat16, and the model's loading
      3 s. Five lines said twice, by one seed: the same bytes.
  - **With no Python,** found and not taken: the user heard Python's
    as the better, and chose it over checking each copy against it.
    - ESpeech, exported to ONNX in Python by the script of GitHub
      `DakeQQ/F5-TTS-ONNX` (Apache-2.0, commit `427f545`) and said from
      Node by the tool's own `onnxruntime-node`: Python's sound, once
      the 21 ms at full scale that its graph adds to each line's end
      are cut (from the same starting noise the two make nearly one
      recording). But a line takes 24 to 35 s on the GPU through
      DirectML, and 71 s on the CPU; and nobody publishes the graphs,
      1.42 GB.
    - ESpeech by CrispASR (GitHub `CrispStrobe/CrispASR`, MIT) was not
      run: it puts a watermark and a signed manifest into what it
      makes, and a spoken English sentence before each clip in a cloned
      voice, and asks two attestations. The user chose not to use it.
    - The fine-tune by qwentts.cpp (GitHub
      `ServeurpersoCom/qwentts.cpp`, MIT, commit `2edb35f`), built here
      for the CPU: 7.4 s a line, the same bytes each run, and by
      measure as loud and as clean as Python's. But it needs the
      talker as GGUF, 2.08 GB, made by its `convert.py`, which is
      Python; and nobody publishes that file, nor the program for
      Windows.
    - Auto mode refused Claude a downloaded program, a build of cloned
      C++ and a cloned script: the user ran those.
    - Their files (the GGUF and ONNX ones, CrispASR's; 14 GB) are
      deleted, at the user's word; what they said stays on the page.
  - No file of the repo changed but this plan.
  - **The voices:** twelve LibriVox readers, six low voices and six
    high, all kept for now, on the user's word that day: Alexander
    Myltsev, tovarisch, Kazbek, Vladimir Anyanov, Vladimir Vakhter,
    Alex Strekalov; Anna Sosnovskaya, Евгения Сивохина, Лена Сухая,
    T.Honcharyk, Galina Seregina, Anastasiia Solokha.
    - Of twenty readers of prose looked at, those with the cleanest
      recordings and plain speech. A voice is one sentence of about
      7 s cut from the reader's recording, with its text: 0.3 MB as a
      WAV, 4 MB the twelve.
    - Both models said four lines of `m4-ru` in each: Whisper heard
      other words in 1 recording of 96, and the detector no stress
      elsewhere. The page to hear them by was
      `out/russian-voices/listen/voices.html`.
    - Step 2 took the clips and their texts into the repo,
      `voices/ru/`.
- Step 2, 2026-11-28, on the user's three answers that day.
  - The answers. The words a line leaves unmarked are marked by
    RUAccent in Python, as the model's demo does. Python's packages are
    an environment of the tool's own, each pinned with its sha256,
    torch among them. The clips are in the repo, and the voices are
    `ru_espeech_m1` to `m6` and `f1` to `f6`, each kind from the
    lowest.
  - `setup` ran whole on this machine: the environment made from the
    lists (156 packages, 3.2 GB fetched, 5.6 GB on the disk), ESpeech's
    files fetched and checked (2.9 GB; the model's 2.7 GB file was
    copied from the trial's folder, and passed the same check), and its
    program started, on the GPU. Run again, it kept all of it, in 16 s.
  - The network off, by a stand-in: every connection from Node refused
    but this machine's own, and Python given a proxy that lets nothing
    through and counts what asks. So `voices` wrote a sample of each of
    the twelve, into `out/voice-samples/`, and nothing asked for the
    network. The user heard the twelve that day: "samples are fine".
  - `make --fit` of `m4-ru`, Sergey given `ru_espeech_m3` in its
    `cast:`, the network off the same way: his 22 lines said, 12 s for
    Python to start and about 3.5 s a line. Made again: all 51 lines
    from the cache, and no Python started. A hint, not an ear's:
    Whisper heard 20 of the 22 word for word (line 46 without its «А
    ты?»). The file is again as the user wrote it. `make
    cartoons/videos/hello.yaml`: its voices and every stage from the
    cache.
  - `npm test` (398, the model's own among them: a line the same from
    two runs) and `npm run typecheck` pass; cartoons' 67 too.
  - Found on the way, and now a rule of the tool's own: a line of a
    word or two («Какие?», «И что?») came out silent, 13 of 72 tried,
    two of them in `m4-ru`. A line now has 0.8 s at least, and one that
    is silent is said again by another draw of its noise: 2 of the 72
    were silent before that second draw, and Whisper heard the line's
    words in 61, for 48.
  - Not tried: the CPU; `setup` on a machine without Python 3.12 (its
    tests alone say what it does there).
  - For step 3: the lists of packages were made to suit `qwen-tts`
    0.1.1 too, so the second model may share the environment. Of the
    trial's folder step 3 still needs `models/qwen-ru`; the rest of
    `out/russian-voices/` may go, at the user's word.
- Step 3, 2026-11-29, on step 2's answers, and two defaults of
  Claude's, said in chat that day: the user, asked whether any should
  change, named none.
  - As step 2 has it. The voices are `ru_qwen_m1` to `m6` and `f1` to
    `f6`, of the same readers' clips. The words a line leaves unmarked
    are marked by RUAccent in Python. The packages are in the same
    environment, two more of them (`qwen-tts`, `sox`): 158.
  - The defaults. The model has no speed, so a video whose `speed` is
    not 1 stops at a line of its voices, saying so. And RUAccent's mark
    on «-нибудь» and «-либо» is taken off: the model follows it, and a
    mark of the writer's on the word does not prevent it.
  - `setup` ran whole: the environment brought to the new lists in
    place (the two packages installed, nothing fetched again), the
    model's files checked (4.5 GB, copied from the trial's folder; each
    has the size and sha256 Hugging Face has at the revision, and the
    README was fetched), and each model's program started, on the GPU,
    and ended. Run again, it kept all of it, in 31 s.
  - The network off, by step 2's stand-in: `voices` wrote a sample of
    each of the twelve into `out/voice-samples/`, and nothing asked for
    the network. The user heard the twelve that day: "samples are
    fine".
  - `make --fit` of `m4-ru`, Sergey given `ru_qwen_m3` in its `cast:`,
    the network off the same way: his 22 lines said, 10 s for Python to
    start. Made again: all 51 lines from the cache, in a second, and no
    Python started. A hint, not an ear's: Whisper heard 21 of the 22
    word for word («Какие?» as «Аккия»). Then Vitalik as
    `ru_espeech_m2` and Sergey as `ru_qwen_m4`: 46 lines said by the two
    programs in turn, in 223 s. The file is again as the user wrote it.
    `make cartoons/videos/hello.yaml`: its voices and every stage from
    the cache.
  - `npm test` (403, both models' own among them: a line the same from
    two runs of each) and `npm run typecheck` pass; cartoons' 67 too.
    ESpeech's program was moved onto what the two share: three of its
    samples, said anew, are the bytes the user heard.
  - Measured. Step 2's 72 very short lines: none silent, and Whisper
    heard the line's words in 64 (ESpeech, with its rule, 61). So the
    model has no rule for them but step 2's second draw. The GPU's
    memory: ESpeech's program holds under 1 GB, Qwen's 4 to 5; with both
    loaded, and 2.5 GB taken by the desktop, each was as fast as alone.
    A line takes about 1.6 times its own length: 4 s for 35 letters,
    26 s for 220.
  - Not tried: the CPU; `setup` on a machine without Python 3.12; an
    environment made anew from the 158 (it was brought from the 156).
  - The trial's folder, `out/russian-voices/` (14 GB), was needed no
    more, and is deleted (above).


## Goal

A character of a Russian video, or its narrator, may have a voice of
ESpeech-TTS-1 RL-V2 or of the Qwen3-TTS stress fine-tune, named as any
voice is. The tool says its lines offline after `setup`, with their
stress marks, the writer's and the tool's. These two voices are said by
Python, each model as its authors run it: a program the tool starts, as
it starts ffmpeg. The rest of the tool stays without Python, and a
video with neither voice needs none. Supertonic's Russian voices stay,
and every video made today makes the same.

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

Both are run by Python, and given every word marked (see `## Now`): by
RUAccent in Python, as ESpeech's demo does, or by the tool, which then
needs RUAccent's dictionary and its network of letters (365 MB, left
out today). Step 2 settles which, with the user's yes.
