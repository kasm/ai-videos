# Plan: facial emotions

## Now

- The user's pick, 2026-11-29: the plugin draws a face's brows, lids
  and curving mouth from the eyes and the mouth the library has, and
  `library.yaml` gains nothing for it.
- Step 1 done 2026-11-29. Checked by `cartoons/src/face.test.ts`,
  `npm test` (78 pass in `cartoons/`, 403 here) and `npm run
  typecheck` in both; each of the 22 videos in `cartoons/videos/` drew
  every frame's SVG as before, hashed as `make` hashes them, and `make
  videos/hello.yaml` wrote its `.svgs` as before. The user accepted the
  list and the look on `cartoons/out/faces.html` that day.
- The user's picks, 2026-11-29: "at once" is `takes=0.1s` (the tool
  refuses `takes=0`), and a refused name or weight has the list in its
  message, the tool's hint being the action's example.
- Step 2 done 2026-11-29. Checked by `npm test` (84 pass in
  `cartoons/`, 403 here) and `npm run typecheck` in both; each of the 22
  other videos in `cartoons/videos/`, `make --fit` again, wrote the same
  `compiled.json` and drew every frame's SVG as before, hashed as `make`
  hashes them; `faces.yaml`'s page drew its 873 frames as the video's
  `.svgs`. The user watched both and accepted them that day.
- Step 3 done 2026-11-29. Checked by `npm test` (85 pass in
  `cartoons/`, 403 here) and `npm run typecheck` in both; each of the 22
  other videos in `cartoons/videos/` drew every frame's SVG from its
  `compiled.json` as before, hashed as `make` hashes them, and `make
  videos/hello.yaml` wrote its `.svgs` as before; `faces.yaml`'s 873
  frames drew the same pixels as before. Each character but Mole, Badger
  and Marten (a few faint pixels) drew the same pixels as before in 65
  sets, still, blinking and talking. The user accepted the sheet of all
  fourteen on `cartoons/out/faces.html` that day.
- The user's picks, 2026-11-29: the guide alone says which eyes and mouth
  a face is drawn on (a check only if a chat's new character could not
  feel); the check runs in two copies of `cartoons/` outside the repo, so
  neither sees the other's new character; the default model, once in
  each language; `cartoons/stories/the-red-kite.md`, kept alone.
- Step 4 done 2026-11-29. Checked by `npm test` (85 pass in `cartoons/`,
  403 here) and `npm run typecheck` in both; `make videos/hello.yaml`
  drew its `.svgs` as before, and no file the picture is drawn from
  changed. A fresh `claude -p` with no tools, the default model, given
  only the prompt for `the-red-kite` from an empty folder, in English and
  with `--language ru`, each wrote one episode that imported and made
  with no edit by hand: Tuk glad and doubtful at once, Mo turning glad in
  three steps over Pip's lines, Rusty the fox drawn with eyes and a mouth
  the face is drawn on, her brows, lids, blush and smile shown. Neither
  used `takes=` for one slow change. The user watched both and accepted
  them that day. **All four steps are done.**


## Goal

A cartoon's characters show what they feel on their faces. A script line
gives a character a set of emotions from a fixed list (joy, sadness,
anger, fear, surprise, disgust, suspicion and shyness), each weighted
from 0 to 1. They combine, so joy at 0.6 with suspicion at 0.8 makes one face.
The face moves from how it was to the new set, either at once or over a
length, so a smile can grow all through another character's line. It
stays that way until a line changes it. The web chat writes these sets
when it turns a story into episodes, in each of the prompt's languages,
and it draws the face of any character it adds. The video and its web
page show the same thing. A cartoon with no emotion in it draws as
before.

**Out of scope:** the body, the arm and poses; the voice (neither Kokoro
nor Supertonic takes an emotion); emotion names that are not on the
list; the tool's `src/` and RayCraft (the faces belong to the cartoon
plugin and are timed by today's script rules); the tool finding a
story's emotions by itself.


## Steps (one session each)

Every step: `npm test` and `npm run typecheck` pass here and in
`cartoons/`, and `cartoons/CLAUDE.md` says what the step added. Each
video in `cartoons/videos/` with no emotion in it, made again, has its
`.svgs` as before. "Before" means drawn with the code as the step
begins, and copied into a folder outside the repo.

### 1. Draw a face that feels several things at once (cartoons)

The plugin draws a character's face from a set of emotions, each 0 to 1,
with whatever new art that takes (brows that slant, a mouth that curves:
a shape today is a rect or an ellipse, and does neither), tried on Pip,
Bramble and Maya. How a set's emotions share one face is settled here,
neither as their mean nor as their sum, starting from
`docs/facial-emotions.md`, section 4. The list is drawn as the Goal
names it, and changes only with the user's yes.
`Effort: xhigh`. **Done when:** a command writes a sheet,
`cartoons/out/faces.html`, showing the three characters with each
emotion on the list at 0.5 and at 1, joy at 0.2, 0.4, 0.6, 0.8 and 1,
the request's joy 0.6 with suspicion 0.8, two emotions that pull against
each other (joy with sadness) and two that pull the same way (fear with
surprise), each face also shown mid-blink and talking. The user has
accepted the list and the look, and a face with no emotion looks as it
does today.

### 2. Change a face over time in a script (cartoons)

A line sets a character's emotions, and the face eases from how the
scene had it to the new set: at once, at its own pace, fitted to the
words it goes with, or over all of another character's line. It stays
that way until another line changes it. The check refuses a name not on
the list, or a weight outside 0 to 1, with the list as its hint, and the
action is described in English, Ukrainian and Russian. The guide's
example cartoon has such a line in each language, and the guide, in all
three, and `cartoons/README.md` no longer say that faces never change.
**Done when:**
the cartoon's script and picture tests show Maya's smile growing from
none to joy 0.9 over all of a 6 s line of Pip's and holding after it, a
combined set, a set changed twice in one scene, and each refusal. A new
`cartoons/videos/faces.yaml` with all of these makes as a video and as a
page with the same frames, and the user has watched both and accepts
them.

### 3. Give every character its face (cartoons)

The other eleven characters in `library.yaml` get what step 1 settled,
each still looking like itself. **Done when:** the step 1 sheet has all
fourteen characters, each with every emotion at 1 and the request's
pair, and the user accepts it.

### 4. Teach it to the web chat (cartoons, the episode skill)

The guide, in all three languages, says how a story's feelings become
sets and when a face changes slowly, with an example that compiles. Its
section on drawing a new character covers the face too. The episode
skill looks at faces in its frames. **Done when:** a fresh `claude -p`
with no tools is given only the prompt for a story written for this
check: one character grows glad while another speaks, one doubts and is
glad at once, and one character is new. Run in English and with
`--language ru`, it gives episodes that import and make with no edit by
hand, and that have combined sets, a face changing over another
character's line, and the new character drawn with the face's parts.
The user accepts them.
