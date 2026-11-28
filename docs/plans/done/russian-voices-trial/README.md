# The Russian voices' trial folder, and how to make it again

`out/russian-voices/` held the trial of the plan beside this folder,
`russian-voices.md`: both models said as their authors run them, the
pages the user listened by, the ways with no Python, the readers picked,
and the checks of steps 2 and 3. It was 14 GB, and was deleted on the
user's word on 2026-11-29. The tool needs none of it: it reads its own
`.cache/` and `voices/ru/`.

What is kept here:

- `scripts/`: the folder's own scripts, as they were. Each says on top
  what it does, what it writes and how it is run.
- `checks/`: the scripts that checked steps 2 and 3.

Nothing they made is kept: no recording, no page, no log. The plan's
`## Now` has the numbers.

## Before a script is run

1. Copy `scripts/` to `out/russian-voices/scripts/` (git ignores
   `out/`). A script writes beside itself, in `out/russian-voices/`, and
   imports the tool by `../../../src/`: it runs from nowhere else.
2. Type each command in `out/russian-voices/`. A `.sh` script that git
   wrote with CRLF line ends (`core.autocrlf`) needs LF ones before bash
   runs it.
3. The machine it was made on: Windows, Node 24, ffmpeg, curl, Git Bash,
   an NVIDIA GPU of 8 GB, and Python 3.12 with its own torch 2.12.0 for
   CUDA 12.6. The tool set up (`npm run video -- setup`), as its voice
   cache and its marks are read.
4. Two Python environments, over the machine's own packages:

   ```
   python -m venv --system-site-packages py-espeech
   py-espeech/Scripts/python -m pip install f5-tts==1.2.0 ruaccent==1.6.0
   python -m venv --system-site-packages py-qwen
   py-qwen/Scripts/python -m pip install qwen-tts==0.1.1
   ```

   Their other packages were whatever pip picked that day. The tool's
   own list, `python/requirements.txt`, pins one set that runs both.
5. `scripts/lines.ts` marks every word by the word-stress trial's port
   of RUAccent, `out/stress-sources/scripts/ruaccent.ts`, with the files
   that trial's `fetch.sh` fetched. That folder is another trial's, and
   was not deleted with this one. Without it, RUAccent's own Python
   (`scripts/ruaccent_py.py`) marks the 51 lines the same.

## What is fetched

| What | By | Into | Size |
| --- | --- | --- | --- |
| Both models, at their pinned revisions | `bash scripts/fetch-models.sh` | `models/` | 6.8 GB |
| Whisper (`openai/whisper-large-v3-turbo`), and what the stress detector reads (`jonatasgrosman/wav2vec2-large-xlsr-53-russian`), RUAccent's files, Vocos | the scripts, when they first need them | `hf/` | 5.6 GB |
| The readers' recordings, from archive.org | `python scripts/fetch_readers.py` | `refs/librivox/` | 0.2 GB |

Two things were fetched by hand, with curl, and no script does it:

- `refs/librivox/dvoryanskoegnezdo_01_turgenev_128kb.mp3`, from
  `archive.org/download/dvoryanskoegnezdo_1906_librivox/`, for
  `ref-reader.ts`.
- `refs/librivox/search.json`, for `readers.py`: archive.org's advanced
  search answered as JSON, for the query `collection:librivoxaudio AND
  language:(rus OR Russian OR ru)`, the fields `identifier`, `title`,
  `creator`, `description`, `downloads`, 400 rows.

`pages/` held each model's page as it was on 2026-11-28, its README and
what Hugging Face's or GitHub's API said of it: read for the plan, and
needed by no script.

## Step 1: the page of both models (`listen/listen.html`)

In this order:

```
node scripts/lines.ts
node scripts/ref-supertonic.ts
node scripts/ref-reader.ts
py-espeech/Scripts/python scripts/ruaccent_py.py
py-espeech/Scripts/python scripts/espeech_py.py
py-qwen/Scripts/python scripts/qwen_py.py
py-qwen/Scripts/python scripts/judge.py
python scripts/heard.py
node scripts/page.ts
```

- `ref-reader.ts` cuts the seconds its own top names. They were found
  with `asr.py --words` on the recording's first 150 s.
- Five lines were said twice, to see the same bytes: each model's script
  again with `--voices supertonic --ways all --lines 13,49,58,60,61
  --out espeech-again` (or `qwen-again`).

## Step 1: the ways with no Python, found and not taken

- **ESpeech as ONNX, from Node.** Clone
  `github.com/DakeQQ/F5-TTS-ONNX` at commit `427f545` into
  `src/F5-TTS-ONNX`. Then `py-espeech/Scripts/python -m pip install onnx
  onnxslim onnxconverter-common`, `espeech_onnx_prep.py`,
  `espeech-export.cmd`, `node scripts/espeech-node.ts`, and to compare
  with Python, `espeech_same_noise.py` and `espeech_stages.py`.
- **The fine-tune by qwentts.cpp.** Clone
  `github.com/ServeurpersoCom/qwentts.cpp` at commit `2edb35f` into
  `src/qwentts.cpp`. Then `py-qwen/Scripts/python -m pip install gguf`,
  `bash scripts/convert-qwen.sh`, and `qwen-cpp.cmd`, which builds it
  with Visual Studio 2019 Build Tools and says the lines.
- **CrispASR** was not run. `convert-espeech.py` was written for it and
  never run.

Auto mode refused Claude a downloaded program, a build of cloned C++
and a cloned script, so the user ran those in a terminal:
`espeech-export.cmd` and `qwen-cpp.cmd` are written for that.

## Step 1: the readers, and the page to pick them by (`listen/voices.html`)

```
python scripts/readers.py
python scripts/fetch_readers.py
py-qwen/Scripts/python scripts/reader_words.py
py-qwen/Scripts/python scripts/pick_clip.py
py-espeech/Scripts/python scripts/make_voices.py
```

Then four lines of `m4-ru` in each reader's voice, by each model, and
the page:

```
py-espeech/Scripts/python scripts/espeech_py.py --voices <keys> --ways all --lines 13,49,58,60 --out voices-espeech
py-qwen/Scripts/python scripts/qwen_py.py --voices <keys> --ways all --lines 13,49,58,60 --out voices-qwen
py-qwen/Scripts/python scripts/judge.py voices-espeech voices-qwen
node scripts/voices-page.ts
```

`<keys>` are the twelve picked, split by commas: `myltsev`, `reader`
(tovarisch), `kazbek`, `anyanov`, `vakhter`, `strekalov`, `sosnovskaya`,
`sivokhina`, `sukhaya`, `honcharyk`, `seregina`, `solokha`. In that
order they are the tool's `m1` to `m6` and `f1` to `f6`
(`voices/ru/readers.json`). `make_voices.py` has each one's sentence, as
Claude read it over.

## Steps 2 and 3: the checks (`checks/`)

They name this machine's folder, `d:/m/web/ai-videos`, and run from
anywhere.

| Script | What it checks |
| --- | --- |
| `offline.mjs`, with `no-network.mjs` | A command of the tool with the network refused: `node offline.mjs d:/m/web/ai-videos voices`. Node may connect to this machine alone, and any other program gets a proxy that lets nothing through and counts who asked. |
| `short.ts`, `short_qwen.ts` | 72 very short lines by ESpeech's program, and by Qwen's: 8 texts, 3 voices, 3 draws, each written as a WAV. |
| `short_judge.py` | Of those, how many are silent, and in how many Whisper (`scripts/asr.py --out <folder>/said.json <folder>`) heard the line's words. |
| `who_lines.py` | A speaker's lines of a compiled scenario copied from the voice cache, and what Whisper heard of each. |
| `vram_espeech.py`, `vram_qwen.py` | The GPU's memory each model holds, and a line's time, alone or with the other loaded. |
| `same_as_heard.ts` | Three of ESpeech's samples said anew are the bytes in the voice cache. |
| `qwen_hashes.py` | The size and sha256 of each of the Qwen model's files, against what Hugging Face has at the revision. |

`m4-ru` was made with `--fit` and a `cast:` changed for the check, then
put back: the plan's `## Now` says with which voices.
