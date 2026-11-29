# Cartoons: notes for AI assistants

Simple 2D cartoons with talking characters. Each cartoon is written as a
script; the video tool (`..`, the root of this repo) turns it into a
video with a spoken voice, offline and with no AI. This folder is one of
the tool's projects, and a session for it is opened in the repo's root.

## Where things are

- `package.json`: its `"ai-videos"` names this project's plugin for the
  tool (`"plugin": "./src/plugin.ts"`), and holds the settings every
  cartoon shares: the narrator's `voice`, one in each language, the `fps`.
- `library.yaml`: what the cartoons name: each character, drawn once,
  with its voice, the backgrounds, and the sounds a script plays (The
  library, below).
- `sounds/`: the sounds' files, in git: plain ones, which
  `sounds/make.mjs` makes with ffmpeg from nothing (`node
  sounds/make.mjs`, the same bytes every time), under the repo's licence.
  Any other put there is the user's own, licensed for a public repo.
- `videos/<name>.yaml`: one cartoon, written by hand or by an AI session:
  `use: cartoon` on top, then its scenes, each with its script, in names:
  the library's characters and backgrounds, places as marks or worked out
  from others, each line written once (The script, below; the tool's
  `AGENTS.md`, "A script").
- `.cache/<name>/`: what the tool makes on the way (the compiled scenario,
  the clip, the build); `out/<name>.mp4`: the finished video,
  and `out/<name>.html`, its web page.
  Made, not in git, never edited.
- `stories/<name>.md`: a story in prose (a book's chapter), the source of
  its episodes, `videos/<name>-1.yaml` and on. The tool wraps it in its
  prompt for a web chat, and imports the chat's reply, pasted into
  `stories/<name>.reply.md` (Running, below). The `episode` skill
  (the repo's `.claude/skills/episode/`) answers the same prompt itself. Either way a
  new character, with its voice, or a new background goes into
  `library.yaml` without asking (the user's standing yes), and nothing
  already there changes. A sound does not: it is a file, which the user
  adds.
- `src/`: the cartoon plugin, the module the tool runs to check a
  cartoon's script and draw its clip (the tool's `AGENTS.md`, "Plugins").
  Its code is part of what the tool's cache keys on: a change to a file
  here draws the clips again.
  - `plugin.ts`: the plugin itself: the scene `cartoon`, its stage and its
    script, which is all of it: a cartoon is a script alone.
  - `guide.ts`: the plugin's part of the guide to a script (`SCRIPT_GUIDE`),
    which is the format in the tool's prompt for a web chat: what a cartoon
    can show, a whole file as an example, how to tell a story in it, how its
    feelings become a `feel` and when a face changes slowly, and how to draw
    a new character, its face too, or a background (`DRAWING`). A web chat reads it
    with no other file of this project, so it says all it needs; the tool
    adds how a script is written, the actions, `library.yaml` and the
    voices. It is in English; `guide-uk.ts` and `guide-ru.ts` say the same
    in Ukrainian and Russian (`SCRIPT_GUIDE_UK`, `SCRIPT_GUIDE_RU`), each
    with its example a cartoon in that language, and each action and
    construction is described in all three, in place (`ACTIONS`,
    `CONSTRUCTIONS`). A change to one language is made in the other two.
  - `library.ts`: the library's schema and its check (`readLibrary`), the
    stage, the marks on the ground and each action's own pace (`MARKS`,
    `GROUND`, `PACE`).
  - `script.ts`: the script (The script, below): the actions a line may
    name (`ACTIONS`), its names for numbers (`NAMES`), and the script's
    check, which works each scene and action out in plain numbers
    (`Setting`, `Did`).
  - `places.ts`: where its characters stand: what a place is worked out
    from others by (`CONSTRUCTIONS`), a scene's stage as it begins and walk
    by walk (`stageOf`), how near two may stand (`COVER`), and when.
  - `picture.ts`: one frame's picture, as an SVG, from what the tool says
    the frame shows (`drawScript`): who stands where, facing which way,
    with the arm, the eyes and the mouth how.
  - `face.ts`: a face that feels (How a cartoon is drawn, below): the
    emotions (`EMOTIONS`), how each moves the face, how a set of them
    makes one face (`faceOf`), a set on its way to another
    (`feelsBetween`), and that face drawn on a character's eyes and mouth.
    A script's `feel` sets it (The script, below).
  - `faces.ts`: no part of the plugin, as it writes a file: the sheet of
    faces (Running, below).
  - The rest is the tool's, the same for every plugin: reading the file and
    its script, laying its lines in time, what each frame shows, the SVG
    turned into pixels and the encoder.

## Running

Node 24. From this folder (from the repo's root, `cd cartoons` first, or
give the tool the paths from there: `make cartoons/videos/<name>.yaml`):

- `npm test`: the tests (`node --test`); `npm run typecheck`.
- `npm run faces`: the sheet of faces, `out/faces.html`, to judge them by
  eye: first every character side by side, each emotion at 1 and joy 0.6
  with suspicion 0.8; then each (every one in the library, or those named
  after `--`) with each emotion at 0.5 and 1, joy in five steps and sets of
  two, each face still, blinking and talking, and each emotion on the
  whole character, as big as a video shows it.
- `npm run -s video -- story stories/<name>.md`: the three below in one
  command, by the clipboard, for the user in a terminal on Windows: the
  prompt copied for the chat, each answer the user copies added to
  `stories/<name>.reply.md` and imported, what was refused copied to paste
  back, then each episode made. With the reply's file there, it goes on
  from it; to begin anew, delete it (the tool's `AGENTS.md`, "story").
- `npm run -s video -- prompt stories/<name>.md > <file>`: the prompt for
  a web chat, the story in it: copy the file's whole text into the chat.
  Paste its reply into `stories/<name>.reply.md`; told "continue", add the
  next message after it.
- `--language uk` (or `ru`), on `story` or `prompt`: the episodes in that
  language, whatever the story's own, and the prompt written in it:
  `videos/<name>-uk-1.yaml` and on, beside the English ones, and the
  reply's file `stories/<name>-uk.reply.md` (the tool's `AGENTS.md`,
  "prompt").
- `npm run -s video -- import stories/<name>.reply.md`: writes each
  episode the tool and the plugin take as `videos/<episode>.yaml`, and
  what the reply adds to `library.yaml`, and writes nothing over. What it
  refused comes out as a message to paste back into the chat; add the
  chat's answer to the reply's file, and import again (the tool's
  `AGENTS.md`, "import").
- `npm run -s video -- check videos/<name>.yaml`: checks the file, with
  nothing spoken or written, and no voice model needed: its mistakes each
  with its line and a hint (The script, below).
- `npm run -s video -- make videos/<name>.yaml --fit`: checks the file,
  speaks and measures the lines, and writes the compiled scenario
  (`.cache/<name>/compiled.json`), its timing shown, before anything is
  drawn.
- `npm run -s video -- make videos/<name>.yaml`: the whole video, into
  `out/<name>.mp4`. A stage made from what has not changed since is taken
  from `.cache/<name>/`, and the log says "From the cache".
- `--profile quiet` (or `youtube`, `draft`): the tool's settings of that
  name over the rest, into `out/<name>-quiet.mp4` (the tool's `AGENTS.md`,
  "Settings in layers").
- `--as web`: the cartoon's web page instead, `out/<name>.html`: one file
  that plays offline, with a play button and a seek bar. `make` writes it
  too when `"ai-videos"` (or the file) says `outputs: { web: true }`; it is
  off by default (the tool's `AGENTS.md`, "A video file"). It draws each
  frame with this plugin's code, the same SVG as the video's, and plays
  the video's sound; after the video, it speaks nothing again (the tool's
  `AGENTS.md`, "The web page").

`video` is the tool's command line, found at `..`. The contract between
the tool and this project is the tool's `AGENTS.md`, "Projects". The tool
is also a package here, a link to that folder (`"ai-videos": "file:.."`;
`npm install` makes it), so the tests need the folder too. Drawing needs
`ffmpeg` on the PATH.

## How a cartoon is drawn

The tool checks the script, speaks and measures each line, and lays every
line on whole frames: the compiled scenario,
`.cache/<name>/compiled.json`. With each spoken line it keeps a mouth
track, taken from the voice's loudness: how open the mouth is in each
frame the line sounds in, 0 closed to 1 wide. The tool then:

1. works out what each frame shows: the scene as it began, each action
   begun by then and how far through it is, the time, and whose mouth is
   open, how wide (its `shownAt`);
2. asks the plugin for that frame's picture as an SVG (`drawScript`,
   `picture.ts`);
3. turns the SVG into pixels with resvg, and pipes them to ffmpeg. A frame
   whose SVG is the one before it is not drawn again.

A walk goes from the character's place to its end, slow at both ends, in
a whole number of steps: the character rises a little in the middle of
each. Its look is the plugin's (`STEP`, `BOUNCE` in `picture.ts`), not the
script's. So is the look of everything below: the script names an action,
and `picture.ts` holds its numbers.

A turn mirrors the character, left to right, like a paper cut-out turned
round: it gets narrow, is seen edge-on halfway, and widens again facing
the other way (`THIN`). A look turns a character so to the one it looks
at, in a turn's time, and turns it on as that one goes past it, by how far
past it is (`PASS`): edge-on as it is in front. A jump is hops, each up and
down as a thrown ball goes (`JUMP`), and ends on the ground.

A pose is where the arm is: the part named `arm` turns around the
character's `shoulder`. It hangs as drawn (`stand`), is held straight
forward (`point`), or is raised and swings (`wave`): `ARM`, `SWING`,
`WAVES`. The arm takes `PACE.arm` seconds to get to a pose; a wave goes on
swinging through the lines after it, by the video's time.

Eyes blink: the shapes of the part named `eyes` close towards the part's
middle line for a moment (`BLINK`), every few seconds. When is fixed by
the character's name and the clip's time, so each character blinks at its
own times, the same in every run.

A mouth moves with its character's voice: the shapes of the part named
`mouth` grow downwards as the track says (the top edge stays, the jaw
drops), until wide open they are nearly as tall as wide (`MOUTH_OPEN`,
`picture.ts`). Closed, in a line's pauses and between lines, the mouth is
as the library draws it. Only the speaker's mouth moves: a line's track
opens the mouth of the character who says it, and the narrator's opens
none.

A face shows what its character feels (`face.ts`; the research is the
repo's `docs/facial-emotions.md`): a set of emotions from a fixed list
(`EMOTIONS`: joy, sadness, anger, fear, surprise, disgust, suspicion,
shyness), each 0 to 1. A face is a few numbers, its features: each brow's
height and slant, each eye's upper and lower lid, the gaze, the mouth's
curve, width, skew and opening, a blush (`FEATURES`). Each emotion moves
some of them, each coming in over its own stretch of the emotion's
strength, so a faint smile is the mouth alone (`LOOKS`). Where several
move one region (the brows, the lids, the gaze, the mouth, the cheeks),
each has a share by how strongly it claims it, its strength times its
claim, cubed: so joy with sadness has sad brows over a smile, not a flat
mouth, and fear with surprise does not go past either. A pair that still
looks wrong has a correction of its own (`PAIRS`). The plugin draws it
from the eyes and the mouth the library has, and nothing else:

- a brow above each eye, in the pupil's colour, which shows only as the
  face moves it: with no feeling, and in joy, there is none. On a face
  nearly as dark as the pupils (Mole's) it is lighter, halfway from the
  face's colour to white;
- the lids cut the eye's white, with a line at each lid's edge, and are
  the face's colour: the last shape drawn before the eyes that covers the
  whole of an eye (the body, Bramble's face), so a stripe that only
  crosses the eye (Badger's) does not show through them. A blink squashes
  the eye between its lids, so narrowed eyes close further;
- the pupils move with the gaze, never further out than they are drawn;
- the mouth is drawn as a curve, the library's ellipse when at rest, and
  the voice opens it from where the face has it;
- a blush under each eye.

With no feeling the character is drawn as before, frame for frame. Every
character in the library shows each emotion so. A character whose eyes
are not white ellipses each with a pupil, or whose mouth is not one
ellipse, shows no feeling there.

A face changes as a script's `feel` says (The script, below): each
emotion's weight goes from the set before to the new one, slow at both
ends (`ease`), and every frame's face is worked out from the weights
as any mix's. So a smile grown over a line passes through each of its
strengths, and the middle of a change is a mix of the two sets. A scene
begins with every face feeling nothing.

## Voices

Each speaker has a voice of its own. The narrator's is `package.json`'s
`"ai-videos"` `voice`, and so is any line's that names no speaker; each
character's is its `voice` in `library.yaml`, which the tool reads as the
cast (the tool's `AGENTS.md`, "The cast"):

```yaml
characters:
  pip:
    voice: { en: am_puck, uk: uk_m1, ru: ru_m1 }
    parts: …
```

- **A cartoon's language** is English, or what its file says on top,
  `language: uk` (or `ru`), and each line is said in its speaker's voice
  in that language (the tool's `AGENTS.md`, "A video's language"). A
  voice is one, which speaks its own language (`voice: am_puck`), or one in
  each language, as above; the narrator's in `package.json` is the same.
  A line whose speaker has no voice in the cartoon's language, or one of
  another, is refused, with that language's voices; so is a line in
  Cyrillic letters in a cartoon in English, one that forgot its
  `language:`. Every character here
  has one in English, Ukrainian and Russian, each the same one of
  Supertonic's in both (Pip's `m1`); Marten shares Tuk's, as the two never
  meet. `videos/meet-uk.yaml` and `videos/meet-ru.yaml` are `meet` in
  Ukrainian and in Russian.
- **A word's stress** is marked by the tool before the voice says the
  line: in Ukrainian each word, in Russian only a homograph (дела́,
  де́ла), read from its sentence. `check` and `make` list the words it
  was not sure of, each as it is said: `гнізда́ (or гні́зда): line 12`.
  One that is said wrong is marked in its line: an acute (U+0301) right
  after its stressed vowel, `за́мок` or `замо́к`, which the tool then
  keeps. Mark no word that is said right: a mark may spoil how its word
  is read. The voice reads the mark, and the captions leave it out (the
  tool's `AGENTS.md`, "A word's stress").
- A line's `who` is its speaker: the tool says the line in that voice,
  and what a frame shows opens that character's mouth with the line's
  track (the narrator's opens none).
- Every character in the library has a voice: the tool refuses one
  without. A `cast` in `package.json` is refused: a voice has one home. A
  cartoon's own file may give `cast:`, on top beside `use:`, over the
  library's, for a voice only it uses.
- A character the scene does not place is a voice off stage: it is heard,
  and no mouth moves.
- A voice is one of the tool's (Kokoro's in English, Supertonic's in
  Ukrainian and Russian): `npm run -s video -- voices` writes samples of
  several into the tool's `out/voice-samples/` and lists every name, by
  language. `make` prints the speaker and voice of each character's line.
- In Russian the tool has twelve readers' voices more, each as two
  models say it: ESpeech's (`ru_espeech_m1` to `m6`, `ru_espeech_f1` to
  `f6`) and Qwen's (`ru_qwen_m1` to `m6`, `ru_qwen_f1` to `f6`), said by
  Python on a machine set up for them (the tool's `AGENTS.md`, "The
  voices"). Qwen's follow a stress mark, and have no speed. A new
  character is given none of them, and a story's prompt does not list
  them: the user gives one, in the library or a cartoon's `cast:`.
- `videos/meet.yaml` has two characters and the narrator, three voices.

The picture depends only on the compiled scenario and the library, so two
runs draw the same frames. `.cache/<name>/clips/<name>-landscape.mp4.frames`
holds a hash of each frame's pixels, a line a frame: compare two runs'
files to see it, or to find the frame where they part.

## The script

A cartoon is `videos/<name>.yaml`: `use: cartoon` on top, then its scenes,
each with a `script:`, a block of lines. `videos/hello.yaml` is the
smallest whole one, `videos/sundown.yaml` has every action but a look,
and `videos/all-at-once.yaml` has what can happen at once: a chorus, an
interruption, words that end with a walk, a radio and a murmur lower than
the talk over them, its pauses all of one named value, its second scene's
places worked out from others, and in its third, several who act at once,
one who walks, waves and talks, two who look at it all the way past them,
and a background that changes at a word; and a tune under all three
scenes, a jingle the news waits for and a rustle at a word.
`videos/faces.yaml` has faces that change in each way there is: a smile
grown all through another's line, two feelings at once, a face at its own
pace, at once at a word, fitted to words, and back to none. `make` checks
and compiles it (`.cache/<name>/compiled.json`; `--fit` stops there), and
makes the video and the page from that and the library's drawings. The
tool keeps its own keys (`use`, the settings a cartoon may give over the
project's: `language`, `voice`, `cast`, `speed`, `fps`, `loudness`, `timing`,
`quality`, `outputs`, and a script's `values` and `script`), and every
other key beside the scenes is refused. The tool's `AGENTS.md`, "A
script", has the form of lines and blocks, the check, the compiled
scenario and what a frame of it shows; its "Values" has what may be set,
where and for whom, and "What happens at once" the laws of time.

```yaml
use: cartoon

scenes:
  - background: meadow
    places: { pip: off-left }
    script: |
      pip walk to=middle
      & narrator say: This is Pip. Pip walks into the meadow.
      narrator say: And here, Pip stops.
```

- **A name** is the library's: a scene's `background`, a character in its
  `places`, who does a line. A name the library lacks is refused, with the
  names it has and the nearest. A video draws nothing of its own.
- **A scene** has the `background` it begins with, the place each of its
  characters begins at (`places`), who of them begins facing left
  (`faces: { mo: left }`; the others face right, as drawn), its `script`,
  and the tool's `values`. Every other key is refused. Scenes follow each
  other in one clip, and each begins anew: its own places, everyone facing
  as it says, every arm hanging, every face feeling nothing.
- **A line** is the tool's: who, the action, its values, and after a
  colon the words. `say` is the tool's action; `narrator` is nobody on
  the stage, and a name the file's `cast:` gives a voice (a radio) is
  only heard. The lines happen in the order written: a walk above a line
  is over before the line is said.
- **Blocks** are the tool's too: `in order:`, `together:`,
  `ending together:` (its lines end at once) and `under:` (cut where its
  block ends), `&` before a row joined to the one above, and an anchor,
  `@ a.word(mole)`, for one that begins within another. A walk joined to
  words lasts as long as they do, at most twice as fast as its own pace
  and at least half (`timing.moves`), if it is given no length of its
  own; in an `ending together:` it keeps its own pace, and the words
  wait. A feel is fitted as a walk is. No other action is: a hop, a turn
  and an arm keep their pace, and a look goes on to the end of its block.
  An action is never under the rest.
- **The actions** (`ACTIONS`, `script.ts`), each on one channel of its
  character, which does one thing at a time (its voice is the tool's). So
  one character walks, hops, turns, waves, feels and talks at once, each a row of
  its own; two on one channel that would begin at once are refused. All
  are refused for a character the scene does not place.
  - `walk to=<place>`, on `place`: the character goes from where the lines
    above left it to the place, at `PACE.walk`. It is refused to where it
    stands, or to a spot where another stands. A walk turns nobody.
  - `jump times=2`, on `hop`: so many hops (1 when left out), `PACE.hop`
    each, where it stands or on its way.
  - `turn`, on `facing`: it faces the other way from then on (`PACE.turn`).
  - `look-at target=pip`, on `facing` too: it faces another character of the
    scene wherever that one goes, to the end of the look's block (it is
    open; the tool's "What happens at once"), and then stays facing the side
    where that one was as the look ended. So it is joined to the walk it
    watches, or the words it goes with; in its block its character neither
    turns nor looks at anybody else. It takes no `takes`, `speed` or
    `arrive`. One who goes along with another has a walk of its own:
    `mo walk to=right`, `& pip walk to=left-of(mo, near)`.
  - `wave`, `point` and `stand`, on `arm`: the arm takes `PACE.arm` to get
    there, and stays so until another of the three, through the lines after
    it; a scene begins with every arm hanging. `wave` and `point` need the
    character's `arm`.
  - `feel joy=0.6 suspicion=0.8`, on `face`: what the face feels from then
    on, each emotion of `EMOTIONS` the row names at its weight, 0 to 1
    (`60%` is 0.6); what it leaves out is 0, so `pip feel` alone feels
    nothing (How a cartoon is drawn, above). The face eases there from how
    the lines above on `face` left it, in `PACE.feel`; joined to words, it is
    fitted to them as a walk is, so 0.25 to 1 s; with `takes=a.length`, all
    through line `a`; with `takes=0.1s`, at once, its middle unseen (the
    tool refuses `takes=0`). A name off the list, or a weight outside 0 to
    1, is refused by the action's schema, the list in the message. A
    character whose eyes and mouth show no feeling is not refused: it is
    drawn as before.
- **`scene background to=night`** changes the background: at once, as its
  row begins, until another such row of the scene. Everyone stays where
  they are, and goes on with what they do.
  Nobody does it, so its row is the scene's (`SCENE`, `library.ts`): the
  scene does nothing else, and no character of the library is called
  `scene`. It is on a channel of its own, `background`, and is a frame long
  (`AT_ONCE`, `script.ts`), so the next row in order comes a pause after it,
  unless it is given its time (`takes=2s`). Two that would begin at once, a
  name the library lacks and the background that is there already are
  refused.
- **A place** (`places.ts`), in `to` and in the scene's `places`, is one
  of these. Everyone stands on the ground, so it is an x alone, in whole px.
  - A mark: `left`, `middle` and `right` on the stage (x 480, 960 and
    1440), and `off-left` and `off-right` out of sight (x -250 and 2170),
    where any number wait (`MARKS`, `library.ts`). Every other place is on
    the stage, 0 to 1920. The ground is at y 880 (`GROUND`), above the
    caption: a one-line caption, as measured in `hello`, covers about y 890
    to 990, two at once y 880 to 1036.
  - A point, its x. The points a scene comes back to have names, among its
    `values` (`values: { door: 300 }`), and `to=door + 100` is arithmetic.
  - A character's name: where the lines above leave it, in the order
    written, whichever blocks they are in, and above the first line where
    the scene begins it. So `pip walk to=right` above
    `& mo walk to=left-of(pip, near)` has Mo arrive beside where Pip's walk
    ends. As a scene begins, the places wait for each other, whichever is
    written first.
  - `left-of(pip, near)` and `right-of(pip, near)`, the viewer's left and
    right: beside a place, the gap between the two bodies being so many
    widths of the smaller of the two. `near` is 0.3 (`NAMES`), which a scene
    may set otherwise. Beside a mark, a point or a place worked out, which
    have no width, the gap is from that, in the walker's widths.
  - `midpoint(pip, mo)`: half-way between two places.
- **A character's width** is its drawing's, from the leftmost shape to the
  rightmost, the arm and the tail too, half of it on each side of its
  feet: a turn moves nobody. A drawing in the library changed moves who
  stands beside it, in every cartoon made again.
- **One spot:** two characters of the stage keep so far apart that one
  covers at most 0.3 of the smaller one's width (`COVER`), as a scene
  begins and whenever both stand: for two about as wide as Pip, about 150
  px from middle to middle. A walk that ends nearer is refused, unless one
  of the two has surely left by the time the other comes, however long the
  voices turn out to be (the tool's `begun`), whichever is written first:
  so one may take another's place as it leaves, and two may swap. Passing
  by is no standing.
- **A place that cannot be worked out** is refused, with its line: a name
  that is no mark, point or character of the scene; a place off the stage;
  places that go round as a scene begins; a construction the plugin has not,
  or without what it takes. A mistake in a place is not said again for what
  rests on it.
- **How loud:** `volume`, in decibels, on a line that is said or a sound
  that is played, or on a block, a scene or the cartoon for all that is
  heard in it (`say.volume` for the words alone, `radio.volume`,
  `tune.volume`); a character's own, and a sound's, is its `volume` in the
  library. `0dB` is the same for every voice and every sound, and the nearest
  wins (the tool's `AGENTS.md`, "How loud").
- **Captions** are the tool's (its `AGENTS.md`, "A script"): two who talk
  at once have one each, in a smaller row below everyone's feet, the one who
  began first above; of three, the quietest has none.
- **Sounds** are the tool's (its `AGENTS.md`, "A script"): `rustle play`,
  a line as a voice is, and `tune loop`, again and again to the end of its
  block, each a sound of the library. Those that go on over the scenes, from
  one into the next, are in a `script:` on top of the file. The plugin knows
  nothing of them: they draw nothing, and no action is fitted to one.
- **How fast:** `walk to=left speed=slow`, `takes=2s` or `arrive=a.end`,
  on the line, or on a block, a scene or the cartoon for all in it
  (`walk.speed=slow`, `pip.speed=slow`). An action given its speed or its
  time keeps it, whatever is said beside it. `slow` (0.6) and `fast`
  (1.6) are the plugin's names, times an action's own speed (`NAMES`,
  `script.ts`).
- **The check** (`checkScript`) gives each scene as it begins, every
  character it places at its place's point, facing 1 (right, as drawn) or
  -1, and each action with its own length, worked out from how the lines
  above on its channel left the character, in the order written, as that
  is their order in time: a walk as its two points, an arm's action as the
  poses, a jump as its hops, a change of background as its name. A turn says
  only that it turns, and a look whom it is at and how near the two may
  stand: which way a look leaves its character, the voices may say. A
  mistake comes with its line and a hint: the library's names, and the
  nearest. Nothing is mended in a script.
- **The picture** (`drawScript`, `picture.ts`) is drawn from what the
  tool says a frame shows: the scene as it began, each action as far
  through as it is, and whose mouth is open. Places depend on no
  facing, so they come first: a look goes by where the two are in that
  frame, and, when it is over, by where they were as it ended (an action's
  `into` and `length`). So two may look at each other.
- **The guide** to a cartoon is `SCRIPT_GUIDE` in `guide.ts`, the
  plugin's part, and the same in Ukrainian and Russian (`guide-uk.ts`,
  `guide-ru.ts`); the tool adds how a line is written, the actions and the
  constructions. The prompt for a web chat teaches it, in the episodes'
  language (Running, above; the tool's `AGENTS.md`, "prompt"), and `import` checks
  each episode as `check` does. The tests compile each language's example
  against the library, and find the three the same cartoon: the same rows,
  only the words and the voices in their language, Mo's face growing glad
  all through the radio's line, and a set of two.

## The library

`library.yaml`, beside `package.json`, draws what the cartoons name, each
once: the characters and the backgrounds. The tool reads it, takes each
character's `voice` (Voices, above) and its `volume`, when it has one (The
script, above), and the `sounds`, and gives the plugin the rest. A mistake in
it is reported against `library.yaml`.

```yaml
characters:
  pip:
    voice: { en: am_puck, uk: uk_m1, ru: ru_m1 } # or one: am_puck
    volume: -4dB # optional
    shoulder: [100, -203]
    parts:
      body:
        - { shape: rect, at: [0, -170], size: [220, 340], round: 110, fill: "#f2a33a" }
      arm:
        - { shape: rect, at: [100, -150], size: [44, 150], round: 22, fill: "#d9861f" }
      mouth:
        - { shape: ellipse, at: [0, -170], size: [70, 18], fill: "#5b2333" }

backgrounds:
  meadow:
    fill: "#bfe3ff"
    shapes:
      - { shape: rect, at: [960, 950], size: [1920, 260], fill: "#7cc36a" }

sounds:
  tune: { file: sounds/tune.flac, volume: -20dB } # volume optional
```

- **The stage** is 1920 by 1080 pixels: x goes right and y goes down from
  the top-left corner. A point is `[x, y]`. The library draws in points;
  a video places with marks.
- **A shape** is a `rect` or an `ellipse`: `at` is its centre, `size` its
  width and height, `fill` its colour as `#rrggbb`. A `rect` may have
  `round`, its corners' radius.
- **A character** is its `voice`, a `volume` if it is louder or quieter than
  the rest, and its named `parts` (body, arm, eyes, mouth), each a list of
  shapes. Parts are drawn in the order written.
  Their shapes are measured from the point between the character's feet,
  so `[0, -170]` is 170 pixels above the ground. Draw a character
  **facing right**: a turn mirrors it. Three names mean something to the
  plugin:
  - `mouth` is the part that talks: draw it closed, as a flat ellipse,
    with room under it for the jaw to drop (about 0.9 of its width). A
    face curves it. On a character with no `mouth` part nothing opens.
  - `eyes` is the part that blinks, by itself: a white ellipse for each
    eye, then a pupil ellipse in each, which a face's brows and lids are
    drawn on. With no `eyes` part nothing blinks.
  - `arm` is the part that waves and points: draw it hanging straight
    down, on the character's front side (its right, as drawn), after the
    body so it is drawn over it. A character with an `arm` has a
    `shoulder: [x, y]` beside `parts`, the point the arm turns around:
    the middle of the arm's upper end.
- **A background** fills the stage with `fill`, then draws its `shapes` in
  stage coordinates.
- **A sound** is its `file`, a path from this folder, of any format ffmpeg
  reads, and a `volume` if it is not as loud as a voice. Its name is no
  character's. Music to be looped ends where it can begin again.

## Rules

- **Names** are lowercase letters, digits and dashes, a letter first.
- **The video file and the library are the only sources.** The plugin
  keeps no settings of its own, and nothing made is edited by hand.
- **The check draws nothing**, and gives the same for the same script and
  library: the tool runs it on every make.
- **Of the tool's sources, only the module its `package.json` exports
  is imported**: `ai-videos/plugin`, for the plugin's types, for a
  script's words and hints (`NARRATOR`, `nearest`), and in the tests for
  a script's reading, check, compiling and what a frame of it shows. It
  needs none of the tool's packages.
- **The plugin's code is pure**: no Node API (the tool reads the files),
  and a frame's picture is a function of what the frame shows and the library alone:
  no clock, no random number, no font of the machine (a picture holds no
  text; captions are the tool's). So the same code draws the web page: the
  tool bundles `src/plugin.ts` and what it imports for a browser.
