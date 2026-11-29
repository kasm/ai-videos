# Facial emotions: how to show them, grade them and mix them

2026-11-28 · research before adding emotions to the cartoons' faces. It is
not a design: what to build is decided in chat.

The question: how a drawn face shows an emotion, how the emotion grows from
faint to strong, and how two emotions show at once (joy and suspicion). The
special point: a face of two emotions is not the mean of two faces, and not
their sum. Section 3 says why, section 4 how it is solved.

**How to read the links.** A link goes to a page that was opened during the
research, and a quote is from an opened text. "Abstract only" means only the
abstract was read. "Not opened" means the source is cited from another one
that was. My own readings are marked as mine.

**The demonstrations** are in `docs/facial-emotions/`: seven figures,
shown below, and [demo.html](facial-emotions/demo.html), a page with a
slider for each emotion (open it in a browser). They are drawn by one toy
face of sixteen numbers. Its numbers are illustrations: not measured, and
not the app's design. `node docs/facial-emotions/make/figures.mjs` draws
them all again from the face's code, `make/face-core.mjs`.

## In short

1. **Few features carry an emotion.** On schematic faces the brows come
   first, the mouth second, the eyes third. Lids add attitude ("sly",
   "smug"). A face with no mouth or no pupils reads as having no emotion.
2. **An emotion is a set of muscle actions, not a picture.** Science
   describes a face in action units (FACS), and compound emotions are
   described and built at that level, action by action.
3. **Intensity is mostly, but not only, a scale.** People rate a scaled
   pose as stronger, roughly in proportion. But which features take part
   changes with the level (a faint smile is lips alone, a strong one lifts
   the cheeks and narrows the eyes), a face at 20 to 30 % is already
   recognised, and steps finer than 20 % are not told apart.
4. **A mean of two faces cancels, and a sum piles up.** Opposite pulls give
   a blank, same pulls go off the model, and what people then see is one of
   the two emotions, or a third, seldom both.
5. **Faces mix by parts.** A real compound face keeps the actions of both
   emotions and drops the ones that conflict. The oldest working rule is by
   region: the brows of one emotion, the mouth of the other.
6. **Five families of solutions** are in use, often together: composing by
   region, a priority for each feature, a rule for each parameter (add,
   multiply, overwrite), corrective shapes for pairs, and mixes drawn by
   hand with interpolation between them.
7. **Asymmetry is its own channel.** Contempt, a smirk and suspicion are
   one-sided. A symmetric face cannot show them, and in a study asymmetric
   faces scored much better for "suspicious" and "smirk".
8. **Shyness is a display in time.** What is measured is embarrassment:
   the eyes go down first, then a smile is held back by pressed lips. The
   blush comes after the display is over, and is the sign in drawings.
9. **The mouth is shared with speech.** Every system that has both gives
   the mouth a rule: who owns it, or which part of it each owns.
10. **Change is not a linear fade.** Natural faces change feature by
    feature, at speeds that depend on the emotion, and the craft's rule is
    that the eyes go first, by a few frames.
11. **What is not known:** nobody has compared the mixing methods on the
    same faces. The methods rest on anatomy, on craft and on each author's
    examples (section 8).

## 1. What a face says an emotion with

### 1.1 Muscles: the Facial Action Coding System

FACS (Ekman and Friesen, 1978; revised 2002) describes any face as **action
units** (AUs), each the visible work of one muscle or group, and each with an
intensity from A (trace) to E (maximum)
([Wikipedia](https://en.wikipedia.org/wiki/Facial_Action_Coding_System)).
There are 44 AUs, 30 of them tied to specific muscles, and more than 7,000
combinations have been observed
([Tian, Kanade and Cohn, 1999](https://media-lab.ccny.cuny.edu/YLTCCNYHomepage/Publications/cmu-ri-tr-99-40.pdf)).
3D rigs are built on it: MetaHuman's aims at "one control per FACS Action
Unit", and Apple's ARKit tracks 52 such coefficients, each "from 0.0
(neutral) to 1.0 (maximum movement)"
([RigLogic](https://cdn2.unrealengine.com/rig-logic-whitepaper-v2-5c9f23f7e210.pdf),
[ARKit](https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapes),
[ARKit to FACS cheat sheet](https://melindaozel.com/arkit-to-facs-cheat-sheet/)).

The basic emotions as action units, from 230 people photographed and coded
([Du, Tao and Martinez, 2014](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3992629/),
Table 1; fear from the Wikipedia page above). The last column is my
translation to a face of brows, lids and a mouth.

| Emotion | Action units | In words | On a simple face (mine) |
| --- | --- | --- | --- |
| Happy | 12, 25; 6 in half the faces | lip corners pulled, lips parted; cheeks raised | corners up, mouth a little open; lower lids pushed up when strong |
| Sad | 4, 15; the usual code adds 1 | brows lowered and drawn together, their inner ends raised; lip corners down | brows slanted, inner ends up; corners down |
| Angry | 4, 7, 24 | brows lowered, lids tightened, lips pressed | brows down in a V; eyes narrowed; mouth tight |
| Surprised | 1, 2, 25, 26; 5 in two thirds | brows raised whole, jaw dropped; upper lids raised | brows high; eyes wide; mouth a tall O |
| Fearful | 1, 2, 4, 5, 7, 20, 26 | brows raised and drawn together, lids raised and tight, lips stretched, jaw dropped | brows high, inner ends up; eyes wide; mouth open and wide |
| Disgusted | 9, 10, 17 | nose wrinkled, upper lip raised, chin raised | hard without a nose: brows down, lower lids up, one side of the lip raised |
| Contempt | 12 and 14 on one side, faint | one lip corner tightened and raised | a one-sided smile |

Two facts from the same sources matter for everything below:

- **Sad brows are a combination that is not a sum.** Alone, AU 4 lowers the
  brows. With AU 1 "the brows are drawn together but are raised by the
  action of AU 1" (Tian et al.): the slanted brows of sadness are neither
  action's own picture.
- **Disgust needs the nose.** On schematic faces of brows, eyes and a mouth,
  disgust was recognised so badly that the study dropped it
  ([Bartneck and Reichenbach, 2005](https://www.bartneck.de/publications/2005/subtleEmotionalExpressionsSyntheticCharacters/bartneckReichenbachIJHCS2005.pdf)).
  That the nose is why is my reading: it is the region people read disgust
  from (1.2).

### 1.2 Which features matter on a simple face

- **Brows and mouth carry the meaning.** In 128 schematic faces, meaning came
  mainly from the brow and the mouth. With both flat the face was neutral.
  With both moved, "their expression was a function of the combination of
  brow and mouth"
  ([McKelvie, 1973](https://doi.org/10.3758/BF03212402)).
- **Brows first.** Features "could be ordered hierarchically, with eyebrows
  as the most important feature, followed by mouth and eyes"
  ([Lundqvist, Esteves and Öhman, 1999](https://doi.org/10.1080/026999399379041),
  abstract only). A later study adds that "the effect of features was
  modulated by configuration"
  ([2004](https://ciencia.ucp.pt/en/publications/the-face-of-wrath-the-role-of-features-and-configurations-in-conv/)):
  a feature's meaning depends on the others.
- **Each emotion has its region.** People read fear from the wide eyes,
  disgust from the corners of the nose, and happiness from the open mouth
  (Smith et al., 2005, as told in
  [Schyns et al., 2009](https://pmc.ncbi.nlm.nih.gov/articles/PMC2680487)).
- **Readers differ.** Japanese viewers weigh the eyes more, American ones the
  mouth, on drawn faces too
  ([Yuki, Maddux and Masuda, 2007](https://eprints.lib.hokudai.ac.jp/repo/huscap/all/22527/JESP43-2.pdf)).
- **Lids are attitude.** In a study of robot faces drawn on screens (157 of
  them catalogued), faces with no mouth or no pupils were rated unemotional,
  and lids made a face look "sly" and "smug"
  ([Kalegina et al., 2018](https://hcrlab.cs.washington.edu/assets/pdfs/2018/kalegina2018hri.pdf)).
- **Happiness is easy, fear is hard.** On schematic faces happiness was
  recognised at the lowest intensity, and fear badly at any (Bartneck and
  Reichenbach).

![Eight poses of the toy face: neutral, joy, sadness, anger, fear, surprise, disgust, suspicion, shyness](facial-emotions/poses.svg)

*The toy face: two brows (height, slant), an upper and a lower lid to each
eye, a gaze, a mouth (curve, opening, width, skew) and a mark on the
cheeks. The plan's eight emotions are poses of these sixteen numbers.*

### 1.3 What a cartoon adds

- **McCloud's scheme** (*Making Comics*, 2006, chapter 2) is the best known
  recipe for drawn faces. Six "primaries" (anger, disgust, fear, joy,
  sadness, surprise), each at four named strengths, and any two mixed give a
  third face with a name of its own, as colours mix: fifteen pairs, among
  them outrage (anger with disgust), devastation (fear with sadness),
  amazement, cruelty, desperation, disappointment and horror. The book is
  not online. The scheme is reproduced and tested in
  [Stamenković, Tasić and Forceville, 2018](https://pure.uva.nl/ws/files/36481007/1470357218784075.pdf).
  Their readers matched the strengths well and the mixes' names badly, and a
  mixed face "seemed to be more than a simple sum of the parts".
- **Emoji** are a designed vocabulary of minimal faces. Suspicion is
  🤨, one brow raised over a flat mouth
  ([Emojipedia](https://emojipedia.org/face-with-raised-eyebrow)). Slyness
  is 😏, a one-sided half-smile with the eyes glancing sideways. It differs
  from 😒 (unamused) by the mouth alone
  ([Emojipedia](https://emojipedia.org/smirking-face)).
- **Signs beside the face** say what a simple face cannot: manga's sweat
  drop, anger vein, blush lines and spiral eyes
  ([Manga iconography](https://en.wikipedia.org/wiki/Manga_iconography)),
  and Mort Walker's plewds and squeans
  ([The Lexicon of Comicana](https://en.wikipedia.org/wiki/The_Lexicon_of_Comicana)).
- **Studios enumerate** a character's expressions on a model sheet, each
  drawn by hand ([examples on Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Model_sheets)).

### 1.4 Shyness

Shyness is on the cartoons' list (9.1) and is no basic emotion. No study
was found that measures a shy face in adults. What is measured is
**embarrassment**, and shyness itself only in infants and children.

- **Embarrassment is a sequence, not a pose.** In 35 embarrassed and 28
  amused adults, coded by action units
  ([Keltner, 1995](https://greatergood.berkeley.edu/dacherkeltner/docs/keltner.embarrassment.jpsp.1995.pdf)):
  the eyes go down (94 % of the embarrassed, 72 % of the amused), the smile
  is held back (83 % against 48 %), the head goes down (51 % against 17 %),
  and sometimes a hand touches the face. The eyes went down first in 81 %
  of the displays. It begins about 0.7 s after its cause and has "a
  duration of about 5 s".
- **The smile fights itself.** What holds it back are actions that
  "counteracted the upward pull of the zygomatic major": pressed lips
  (AU 24) in four cases of five, a dimple, corners pulled down. And the
  smile is of the mouth alone, without the eyes (71 % against 39 %).
- **As a still face:** "Eyelids narrowed, controlled smile, head turned and
  down", the eyes down
  ([Cordaro et al., 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6901814):
  AUs 7, 12, 15, 52, 54, 64).
- **Shyness in children** is coded as a smile with the gaze or the head
  turned away just before the smile's height (the coy smile, "positive
  shyness"), or as a frown with the same turning away ("negative shyness"):
  "The essence of shyness is therefore an approach-avoidance conflict"
  ([Colonnesi et al., 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5487817)).
  Coy smiles appear from two or three months
  ([Reddy, 2000](https://researchportal.port.ac.uk/en/publications/coyness-in-early-infancy/),
  abstract only).
- **Against shame and sadness.** Shame is the gaze and the head down with
  no smile, and a slumped body
  ([Chung and Robins, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4550404);
  [Tracy and Matsumoto, 2008](https://pmc.ncbi.nlm.nih.gov/articles/PMC2575323)).
  Viewers seldom confuse the two (Keltner). Asked to name an embarrassed
  face freely, they most often said "sad".
- **How well it reads:** 62 to 67 % of American viewers named embarrassment
  from photographs, and 12 % of Korean ones (Chung and Robins).
- **The blush is late, and not needed.** The display is read "within 5 s",
  and the blush "reaches its peak about 15 to 20 s" later
  ([Keltner and Buswell, 1997](https://greatergood.berkeley.edu/dacherkeltner/docs/keltner.buswell.psychbull.1997.pdf)).
  People judged embarrassment from the behaviour alone (Keltner, 1995).
  But a blush is read kindly: faces with one were rated more favourably
  after a mishap
  ([Dijk, de Jong and Peters, 2009](https://cris.maastrichtuniversity.nl/en/publications/the-remedial-value-of-blushing-in-the-context-of-transgressions-a/),
  abstract only).
- **In drawings the blush is the sign.** "A red cheek or hatchings on the
  cheek represents blushing, usually used when embarrassed by romantic
  feelings" (Manga iconography); the lines are *tere-sen*, "embarrassed
  lines. Shy lines"
  ([Japanese with Anime](https://japanesewithanime.com/2020/03/blushing-lines.html)).
  The emoji 😳 is "intended to depict such feelings as embarrassment":
  raised brows, wide eyes, a small closed mouth, blushing cheeks
  ([Emojipedia](https://emojipedia.org/flushed-face)).
- **As a mix** it is near to joy held back: a smile, what holds it, and a
  gaze turned away. With a frown in place of the smile it is the anxious
  kind: children's social anxiety goes with negative shyness and against
  positive (Colonnesi et al.). Plutchik's wheel has no shyness; its shame
  is fear with disgust.

**On a face alone:** the eyes down and to the side, first; the lids
narrowed; a small smile with the lips pressed; a mark on the cheeks. The
head turned and lowered, and the hand at the face, cannot be shown. No
source gives the brows: the raised brows of 😳 describe a drawing.

![Shyness at five levels, and joy with shyness: the mean, by region, and with a corrective](facial-emotions/shyness.svg)

*Shyness on the toy face, its brows left as they are. Above: its features
come in by embarrassment's order, the eyes first and the blush last. Below:
with joy, the mean is half of each; by region, shy eyes sit over an open
laugh; the pair's corrective holds the laugh back, as a smile control does,
into a bashful smile.*

## 2. Intensity

### 2.1 Scales that exist

| Scale | Levels |
| --- | --- |
| FACS, an action unit | A trace, B slight, C marked, D severe, E maximum |
| Plutchik's wheel, eight emotions | three tiers each: annoyance, anger, rage; serenity, joy, ecstasy; apprehension, fear, terror; pensiveness, sadness, grief |
| McCloud, anger | sternness, indignation, anger, rage |
| McCloud, disgust | disdain, aversion, disgust, revulsion |
| McCloud, fear | concern, anxiety, fear, terror |
| McCloud, joy | satisfaction, amusement, joy, laughter |
| McCloud, sadness | dejection, melancholy, sadness, grief |
| McCloud, surprise | alertness, wonder, surprise, shock |

Each level has its own name: a faint anger is a different word, and to a
reader a different thing, from a strong one
([Emotion classification](https://en.wikipedia.org/wiki/Emotion_classification),
Stamenković et al.).

### 2.2 What people perceive

- **Strength follows the movement.** On photographs, "perceived intensity
  varied linearly with the manipulated physical intensity"
  ([Hess, Blairy and Kleck, 1997](https://www.ursulakhess.com/resources/HBK97.pdf)).
  Caricatured faces give the same line
  ([Calder et al., 2000](https://pubmed.ncbi.nlm.nih.gov/10856740/),
  abstract only). So a scaled pose is a fair first answer.
- **On schematic faces the line bends.** With brows, eyes and a mouth moved
  in steps of 10 %, "a curve-linear relationship was found" between the
  movement and the strength seen. Recognition is full by about 30 %
  (happiness by 10 %, anger and sadness by 40 %). Steps of 20 % are told
  apart, steps of 10 % are not (Bartneck and Reichenbach).
- **Too much looks worse.** At high intensity joy was rated less natural
  than at low
  ([Broekens, Qu and Brinkman](https://arxiv.org/pdf/1211.4500)), and
  caricatured faces were rated "less face-like" (Calder et al.).

### 2.3 What changes with the level

The features do not all come in together.

- In happiness the lips set the intensity, and with them come the deeper
  fold from nose to mouth and the lines under the lower lid. A wide grin
  lifts the cheek far enough "to actually narrow the eyes" (Ekman and
  Friesen, *Unmasking the Face*, 1975).
- The cheek raiser is in half the happy faces (Du et al.), and its tie to
  amusement is "substantially reduced" once the smile's strength is
  accounted for
  ([Girard et al., 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC7193529)):
  the cheeks join when the smile is strong.
- A wide stretched mouth appears in fear only when it is exaggerated, and
  two of Du's compound faces are told from a third only "by the strength in
  the activation of their AUs".

### 2.4 How it is built

- **A curve for each feature.** The Grimace face, built on McCloud's
  drawings, drives each muscle from the emotion's value through its own
  curve: "This contraction does not follow value linearly." Some features
  start only when the emotion is strong, others do most of their moving
  early. The curves were fitted to McCloud's four drawings of each emotion
  ([Grimace's documentation](http://web.archive.org/web/20221006193657/http://www.grimace-project.net/assets/grimacedocu.pdf)).
  Bui's talking head does the same with a table for each muscle
  ([thesis, 2004](https://ris.utwente.nl/ws/portalfiles/portal/6043331/thesis_The_Duy_Bui.pdf)),
  and Courgeon's agent with a Bezier curve for each emotion
  ([Courgeon, Martin and Jacquemin, 2008](https://ifaamas.csc.liv.ac.uk/Proceedings/aamas08/proceedings/pdf/paper/AAMAS08_0377.pdf)).
- **In-between shapes.** A 3D rig puts extra sculpted faces at intermediate
  weights, "giving piecewise linear interpolation"
  ([Lewis et al., 2014](https://scribblethink.org/Work/Pdfs/blendshapes_MAIN.pdf),
  section 3.2;
  [Maya's in-between targets](https://help.autodesk.com/cloudhelp/2018/ENU/MayaLT-CharacterAnimation/files/GUID-FF40A342-2F43-42C5-A8C9-8C5E3D91B565.htm)).
  The half-smile is its own drawing, placed half-way to the full smile.
- **A second stage past the top.** In a Rive demo each expression has a
  value from 0 to 100, and going past 100 starts a second animation for it
  ([Facial Expression Demo](https://rive.app/marketplace/669-1300-facial-expression-demo)).

![Joy at five levels: one pose scaled, and features that come in by stages](facial-emotions/intensity.svg)

*Above: one pose, scaled. At 20 % every feature has moved a fifth, the open
mouth too, and the face is vague. Below: the corners first, the cheeks from
the middle on, the open mouth last. Each level is a face one could name.*

## 3. Why a mix is not linear

### 3.1 What "linear" means here

A face is numbers (points, or parameters). With `N` the neutral face and `A`
and `B` two emotions' faces at full strength, shown at strengths `a` and `b`:

```
the sum    F = N + a·(A − N) + b·(B − N)
the mean   F = N + (a·(A − N) + b·(B − N)) / (a + b)      where a + b is over 1
```

The sum is the delta blendshape model of 3D rigs,
`f = b0 + Σ wk·(bk − b0)` (Lewis et al., equation 3). The mean is a
cross-fade, and what an "emotion disc" or a blend along one axis does. Both
are linear: each feature goes along a straight line, and every feature is
treated alike. It is the common way: existing models of virtual agents
usually compute new expressions by "averaging", as
[Niewiadomski and Pelachaud, 2010](https://radoslawniewiadomski.github.io/papers/IJHCS10_niewiadomskietal_draft.pdf)
note.

### 3.2 Six ways it fails

**1. Opposite pulls cancel.** Joy lifts the mouth's corners and sadness
drops them: the mean is a flat mouth, which is neither. The authors of an
MPEG-4 blending scheme say it of their own method: "FAPs [the face's
parameters] with contradicting intensities cancel out"
([Tsapatsoulis et al., 2002](https://ktisis.cut.ac.cy/bitstreams/081a7946-2b15-4e23-96dd-af711db39b32/download)).

![Joy and sadness: the mean cancels, composing by region keeps both](facial-emotions/cancel.svg)

**2. Same pulls pile up.** Fear and surprise both raise the brows, widen the
eyes and drop the jaw: the sum does each twice. MetaHuman's white paper:
"simply activating all the specified deformations is likely to lead to
'multiplied' deformations, which are usually detrimental to the visible
result." And where a mean is used, it "usually favors the most exaggerated
of the emotions that are combined" (Tsapatsoulis et al.).

![Fear and surprise: the sum goes off the model](facial-emotions/overdrive.svg)

**3. Muscles are not additive.** FACS itself says so: "AU combinations may
be additive, in which case combination does not change the appearance of
the constituents, or nonadditive, in which case the appearance of the
constituents changes (analogous to co-articulation effects in speech)"
(Tian et al.; the sad brows of 1.1 are the example). Some actions exclude
each other: pressed lips (AU 24) and parted lips (AU 25) cannot both be
kept, so in "happily disgusted" one is dropped (Du et al.). A talking head's
authors: "the activity of human facial muscles is far from simply additive";
a smile with the lips funnelled for a word "would create an unnatural
movement"
([Bui et al.](https://citeseerx.ist.psu.edu/document?repid=rep1&type=pdf&doi=be9368a95fcfd409de7d43cde754f23ade7bcc14)).

**4. People see categories, not mixtures.** Faces morphed step by step
between two emotions are seen as one or the other, with a boundary between
([Etcoff and Magee, 1992](https://pubmed.ncbi.nlm.nih.gov/1424493/);
[Young et al., 1997](https://pubmed.ncbi.nlm.nih.gov/9265872/); abstracts
only). When all fifteen pairs of basic emotions were blended by adding
muscle activations, only joy with surprise was seen as both. Pairs of like
valence were mostly seen as one pure emotion (anger with disgust as anger),
and several pairs of opposite valence as a third thing: malicious joy,
embarrassment, shame, suspicion
([Mäkäräinen, Kätsyri and Takala, 2018](http://wscg.zcu.cz/WSCG2018/2018-papers/!!_CSRN-2802-17.pdf)).
Their reason: "in a blend the subtle movements may be overshadowed by the
more prominent movements."

**5. The parts are not interchangeable.** A face with one emotion above and
another below is not always a blend. Ekman and Friesen show surprise brows
over a happy mouth and call it "a combination of surprise and happy
elements... but it is not a blend expression": in the real blend the mouth
itself is both dropped open and drawn into a smile (*Unmasking the Face*).
And the split has a direction: sadness with happiness shows sadness above
and happiness below, and "the opposite case does not occur" (Niewiadomski
and Pelachaud, 2010). A smiling mouth under angry brows and angry lips under
smiling eyes are two different faces
([Paradiso, 2002](https://www.ercim.eu/publication/Ercim_News/enw50/paradiso.html)).

**6. The emotion's own model may be linear too.** If happy and sad are the
two ends of one axis (valence), then "happy and sad" is the middle of it:
neutral. But people do feel both at once, at a graduation or a bittersweet
film, and the experience is "better characterized as bivariate"
([Larsen, McGraw and Cacioppo, 2001](https://pubmed.ncbi.nlm.nih.gov/11642354/);
[Larsen and McGraw, 2011](https://pubmed.ncbi.nlm.nih.gov/21219075/);
abstracts only). So emotions that can mix need a number each, not one place
on a shared axis.

A study that asked people to build mixed faces themselves sums it up:
methods like averaging "may be mathematically justifiable but are not
necessarily valid from a perceptual point of view"
([Arya, DiPaola and Parush, 2009](https://doi.org/10.1155/2009/462315);
read from an
[archived copy](https://web.archive.org/web/2017/https://downloads.hindawi.com/journals/ijcgt/2009/462315.pdf)).

## 4. How a mix is made

Five families, from the oldest to the heaviest. Real systems use several.

### 4.1 By region

Ekman and Friesen (1975) divide the face into three areas "capable of
independent movement: the brow/forehead; the eyes/lids and root of the
nose; and the lower face", and show 33 blends, each made "by the two
blended emotions registering in different areas of the face".

- **Du et al.'s rule**, from the 230 people: "the AUs of the subordinate
  categories are used to form the compound category unless there is a
  conflict." Happily surprised is surprise's raised brows with joy's lip
  corners. Angrily surprised is anger's lowered brows with surprise's open
  mouth.
- **Two areas and an order**
  ([Ochs et al., 2005](https://radoslawniewiadomski.github.io/papers/ACII05_ochsetal.pdf)):
  one emotion takes the upper face, the other the lower, by a priority
  between emotions. The basis is Bassili's finding that "negative emotions
  are mainly perceived from the upper part of the face while positive
  emotions on the lower part".
- **Eight areas** (the Greta agent): brows, upper lids, eyes, lower lids,
  cheeks, nose, lip movement, lip tension. Thirty ordered pairs of emotions
  fall into ten "superposition schemes", each a split of the eight, picked
  by fuzzy rules
  ([Bevacqua et al., 2007](https://radoslawniewiadomski.github.io/papers/AISB06_bevacquaetal.pdf);
  [Niewiadomski and Pelachaud, 2007](https://radoslawniewiadomski.github.io/papers/IVA07_niewiadomskietal.pdf)
  and 2010).
  The same machinery makes a **masked** emotion, which is another thing than
  a mix: sadness masked by anger shows anger on the brows and sadness on the
  mouth, and masking A with B differs from masking B with A.
- **Rules by pair** (Bui's thesis): anger with disgust is anger in the brows
  and lids and disgust in the mouth; happiness with surprise is surprised
  brows and a smiling mouth. Each muscle follows one emotion alone, so
  "there will not be conflict values". For pairs with no rule, "only the
  emotion with higher intensity is expressed".
- **In engines** the same thing is a layer with a mask: a layer that
  overrides or adds, on the parts its mask names
  ([Unity](https://docs.unity3d.com/2022.3/Documentation/Manual/AnimationLayers.html);
  Unreal's
  ["layered blend per bone"](https://dev.epicgames.com/documentation/unreal-engine/animation-blueprint-blend-nodes-in-unreal-engine)).

Its limits: a split has a direction (3.2, point 5), a real blend also mixes
within one area, and regions cut too cleanly are "uncorrelated facial
regions which do not appear in the human face" (Bui).

### 4.2 By priority, feature by feature

A softer form of the same: every emotion has an opinion on every feature,
and a priority says whose counts where.

- **Grimace** (a 2D face on McCloud's scheme, the closest thing to the
  cartoons): "a mixture of different emotions is hardly ever just an average
  state." Each emotion's pull on each muscle has a priority `p`, set by
  hand. With `v` the emotion's value and `t` the tension it asks of the
  muscle:

  ```
  t = Σ (vᵢ · pᵢ · tᵢ) / Σ (vᵢ · pᵢ)
  ```

  Joy narrows the eyes and surprise widens them. In joy with surprise the
  eyes stay open, as surprise has the higher priority there. The authors
  call setting the priorities tedious manual work.
- **Bui et al.**: "the parameters involved in the movement with higher
  priority will dominate the ones with lower priority", eased in and out so
  that nothing jumps. The priority depends on the task: speech usually
  beats a smile, but not "when the subject is too happy to utter the speech
  naturally".
- **The larger wins.** Where two expressions use the same action, take the
  maximum, not the sum (Yang and Jia, as cited by Arya et al.; not opened).

### 4.3 By a rule for each parameter

The 2D rig tools give every expression a rule for how it meets what is
already on a parameter. The point is the difference between "I have no
opinion on the mouth" and "I want the mouth neutral", which a sum cannot
tell apart.

- **Live2D** has three: Add ("the values... are added to the parameter
  values"), Multiply ("the value of the parameter at the time of application
  is multiplied") and Overwrite ("ignored and... overwritten")
  ([SDK manual](https://docs.live2d.com/en/cubism-sdk-manual/expression)).
  Multiply is for the eyes: an expression that half-closes them by adding
  cannot fully close them in a blink, and by multiplying it can. Its manual
  also says to leave the mouth's opening at 0 in an expression, so that
  lip-sync works
  ([Facial Expression Mechanism](https://docs.live2d.com/en/cubism-editor-manual/facial-expression-system/)).
- **VRM** (3D avatars) has five emotions (happy, angry, sad, relaxed,
  surprised) that are summed and clamped, and guards the three things an
  emotion collides with: blink, gaze and mouth. Each emotion says for each
  of them `none`, `block` ("set the target weight to 0") or `blend`:

  ```
  factor = 1 − clamp01(Σ weights of the emotions that say "blend")
  blink  = blink · factor
  ```

  The spec's reason: procedural expressions "are valid at the same time as
  other Expressions. The mesh may break"
  ([VRM 1.0, expressions](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/expressions.md)).
- **Rive and Spine** layer animations: Rive's additive blend "plays several
  timelines on top of each other, each with its own amount from 0 to 100"
  ([Rive](https://rive.app/docs/editor/state-machine/states)); Spine applies
  tracks in order, a higher one overriding "only for what is keyed"
  ([Spine](https://esotericsoftware.com/spine-applying-animations)).

### 4.4 By corrective shapes

The 3D answer. Keep the sum, and add a hand-made fix for each pair that
looks wrong, weighted so that it shows only when both are on (Lewis et al.,
section 3.3):

```
f = f0 + w1·b1 + w2·b2 + … + w1·w5·b1,5 + w2·w13·b2,13 + … + w2·w3·w10·b2,3,10
```

"A term w1w5 b1,5 is a bilinear 'correction' shape that is fully added only
when w1 and w5 are both one, and is completely off if either is zero."

- **How much of it there is:** "The majority of the blendshape targets in
  modern professional models with hundreds of targets are these combination
  shapes." A MetaHuman face has "more than 200 controls for expressions,
  complemented with 1,000+ corrective expressions".
- **The weight** is the product, or the smaller of the two, or the smaller
  one smoothed: Maya offers all three
  ([Add Combination Target Options](https://help.autodesk.com/cloudhelp/2017/ENU/Maya/files/GUID-2BB492B9-4056-4877-A667-8ED43621CFB2.htm)).
- **Its faults**, in the authors' own words: the product has "little effect
  over most of the range of the sliders and then appears relatively
  suddenly", and "the number of complex expressions exponentially rises...
  not feasible to enable a corrective solution for every possible
  combination, but the most important combinations can be served".
- **Not every pair needs one:** the brow and the mouth corner are far apart,
  and seldom need a correction (Lewis et al.). Corrections are for features
  that two emotions both move.

### 4.5 By mixes made by hand, and interpolation between them

Give up computing the mix: draw it, and compute only what lies between
drawings.

- **Pose space deformation**
  ([Lewis, Cordner and Fong, 2000](https://www.scribblethink.org/Work/PSD/PSD.pdf)):
  sculpted faces are points in a space of a few axes, and any place between
  is interpolated smoothly from the nearest ones. "A sculpted pose that
  represents the simultaneous activation of several parameters (e.g. happy
  but surprised, or smiling with a wink) can simply be saved at the
  appropriate location in the pose space."
- **In 2D tools:** Toon Boom Harmony's Grid Wizard makes a 2D control that
  can "interpolate between four facial expressions"
  ([Grid Wizard](https://docs.toonboom.com/help/harmony-20/premium/master-controller/about-grid-wizard.html)).
  Game engines do the same for motion
  ([Unity's 2D blend trees](https://docs.unity.com/en-us/engine/current/manual/animation-section/animation-mecanim/animation-animator-controller/animation-state-machines/animation-blend-trees/blend-tree-2dblending),
  [Unreal's blend spaces](https://dev.epicgames.com/documentation/unreal-engine/blend-spaces-in-unreal-engine)).
  The weights that make this work (1 at a sample, 0 at the others, smooth
  between) are in
  [Johansen's thesis, 2009](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf),
  section 6.3.
- **Robots and agents:** Kismet's face is nine basis postures in a space of
  arousal, valence and stance, "blended using a localized weighted average
  based on the current affective state"
  ([Breazeal, 2002](https://web.media.mit.edu/~cynthiab/Papers/Breazeal-IJRR02.pdf)).
  It shows one emotion at a time: the space gives the in-betweens, not two
  emotions at once. Courgeon et al. read a point in a cube of pleasure,
  arousal and dominance "as a blend of these 8 emotions", the ones at its
  corners.
- **By hand, all of it:** McCloud's fifteen mixes are fifteen drawings.
  Google's Emoji Kitchen, which mixes any two emoji, is "specially
  handcrafted by the designers at Google"
  ([Daniel, February 2020](https://blog.google/products/android/feeling-all-the-feels-theres-an-emoji-sticker-for-that/)),
  over 14,000 combinations by the end of that year
  ([Daniel, December 2020](https://blog.google/products/android/emoji-kitchen-new-mashups-mixing-experience/)).
- **From people:** Arya et al. had 30 people build faces for mixed emotions
  and turned what they built into rules for each facial action ("IF Arousal
  is PositiveHigh THEN OpenJaw is 40%"). The rules came closer to the
  people's faces than a weighted average of standard expressions did.

Its cost is the count: pairs of six emotions are fifteen, and each strength
of each is more.

### 4.6 Asymmetry

The emotions the question names are one-sided.

- **Contempt** is the one universal expression that is: a lip corner
  tightened and slightly raised, on one side
  ([Ekman and Friesen, 1986](https://www.cs.columbia.edu/~julia/papers/ekman&friesen03.pdf)).
- **Scepticism**, by Ekman and Friesen: surprise's brows alone are a
  question, and with a disgust mouth they become "disbelief, incredulity,
  skepticism". Angry and happy together show "scorn or smugness".
- **Asymmetric lips** are read as "contempt, doubt and defiance"
  ([Senechal et al.](https://www.affectiva.com/wp-content/uploads/2017/03/Smile_or_Smirk_Automatic_Detection_of_Spontaneous_Asymmetric_Smiles_to_Understand_Vi.pdf)),
  and the smile of dominance is "asymmetrical", with a raised upper lip
  ([Rychlowska et al., 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC6056899/)).
- **On a synthetic face**, one blended differently in its left and right
  halves scored far better than the symmetric face for "smirk", "vicious"
  and "suspicious", and worse for plain emotions such as sadness
  ([Ahn et al.](https://infoscience.epfl.ch/record/187597/files/Ahn_AsymFace_preprint.pdf),
  58 viewers).
- **In the craft:** surprise and fear have symmetric brows; curiosity,
  suspicion and contempt asymmetric ones
  ([AnimSchool, 2025](https://blog.animschool.edu/2025/03/21/animating-eyebrows/)).

No FACS study of suspicion itself was found. The usual drawing (half-closed
lids, one brow up and one down, a glance sideways) is the convention of
emoji and of animators, and Kalegina's "sly" lids agree with it.

### 4.7 Limits

Whatever the rule, the result is held in what the face can do: a weight
stays in 0 to 1 (Lewis et al.; VRM clamps; ARKit's range), and some rigs
ask the weights to add up to 1, a rule Lewis et al. find "desirable to
relax". A hard clamp makes a corner in the motion. Bending the value
towards its limit does not (my addition; the toy face does it).

### 4.8 Side by side

| Family | What it mends | What it costs | Who uses it |
| --- | --- | --- | --- |
| By region | cancelling, piling up | a table of who takes which area; splits have a direction | Ekman and Friesen, Greta, Bui, engine layers with masks |
| By priority | the same, gradually, with intensity | a priority for each emotion and feature, set by hand | Grimace, Bui's talking head |
| A rule for each parameter | collisions with blink, gaze and speech | a rule for each expression and parameter | Live2D, VRM, Rive, Spine |
| Corrective shapes | pairs that look wrong when summed | a shape for each pair; the count grows fast | film and game rigs, MetaHuman |
| Mixes by hand | everything, for the mixes drawn | a drawing for each mix and strength | McCloud, Emoji Kitchen, pose space, Toon Boom |

![Joy and suspicion: the mean, the sum, by region, with a corrective, and at other strengths](facial-emotions/joy-suspicion.svg)

*The question's own example on the toy face. The mean is a mild, symmetric
face that says neither. The sum shuts an eye, as both emotions raise the
lower lids. By region, suspicion has the brows, lids and gaze, and joy the
mouth: readable, but a laugh. The corrective for the pair closes the laugh
into a one-sided smile: sly. The last two show the strengths changing
gradually.*

**What the toy face does**, so that the figures can be judged
([demo.html](facial-emotions/demo.html) shows the three side by side, with
every number):

- intensity: each feature of an emotion comes in over its own stretch of
  the emotion's strength (2.4);
- the mix: Grimace's formula of 4.2, with a priority for each emotion and
  region, and each claim (strength times priority) cubed, so that the
  stronger claim wins more clearly;
- a pair's corrective, weighted by the product of the two strengths (4.4):
  joy with suspicion, joy with sadness, joy with anger, joy with shyness;
- every number bent into its range (4.7).

## 5. The mouth is shared with speech

A talking face has two users of one mouth. Nobody mixes them freely.

- **One owns, the other yields.** VRM's `overrideMouth` lets an emotion
  block or weaken the lip-sync shapes (4.3); the spec's own example is "Do
  not lip sync during `happy`".
- **Each owns a part.** Live2D's manual: an expression leaves the mouth's
  opening at 0, and lip-sync drives it. The emotion keeps the mouth's form.
- **By priority.** Speech usually wins over the smile, unless the character
  is "too happy to utter the speech naturally" (Bui et al.).
- **By the craft:** "Don't let facial expressions conflict with dialogue"
  (Ollie Johnston's rules, as quoted by
  [Levin](https://flong.com/archive/blog/2009/johnstons-rules-of-expressions-for-eyes-and-time-travel/index.html)).
- **By swapping:** Adobe Character Animator replaces the mouth's drawings
  and warns that lip-sync shows the normal mouth unless the alternates are
  added to the trigger
  ([tutorial](https://www.adobe.com/learn/adobe-character-animator/web/use-triggers-to-control-animation-behaviors)).

The best known model of expressive lip-sync, JALI, splits speech into a jaw
and a lip action, and leaves emotion out: "Emotional speech styles... were
explicitly excluded"
([Edwards et al., 2016](https://dgp.toronto.edu/~elf/JALISIG16.pdf)).

## 6. Change over time

- **Natural change is not a linear fade.** "Natural facial movement
  typically follows nonlinear trajectories in which shifts in geometric
  vertex motion occur at different points in time... transitions... are not
  constant but asynchronous and variable." A linear morph lacks this, with
  "a negative impact on expression perception"
  ([Krumhuber et al.](https://discovery.ucl.ac.uk/10174951/2/Krumhuber_The%20role%20of%20facial%20movements%20in%20emotion%20recognition_AAM2.pdf)).
  Non-linear motion "generally improves perceived quality over linear blend
  shape motion", though not for every action
  ([Cosker, Krumhuber and Hilton, 2010](https://doi.org/10.1145/1836248.1836268),
  abstract only).
- **Speed is part of the emotion.** Sadness is recognised best from a slow
  change, happiness and surprise from a fast one, anger from a medium one
  ([Kamachi et al., 2001](https://pubmed.ncbi.nlm.nih.gov/11515959/),
  abstract only).
- **Coming and going differ.** A change played backwards has "different
  emotional meanings" (Krumhuber et al.). Deliberate smiles come and go
  faster than spontaneous ones
  ([Schmidt et al., 2006](https://pmc.ncbi.nlm.nih.gov/articles/PMC2668537)).
- **An envelope.** Agents give an expression an attack, a sustain and a
  release (Greta: attack, decay, sustain, release; Broekens et al.: 0.4 s in,
  0.3 s held, 0.3 s out, and 1 to 2 s recommended in real use).
- **The eyes first, by frames.** Ollie Johnston: "expression originates in
  the eyes", "eyes in close-up should move 3 frames ahead of accent", and a
  blink closes 3 to 4 frames ahead (about 125 to 160 ms at 24 frames a
  second). The brows may lead the head or the mouth, the inner brow being
  the more active (AnimSchool).
- **Not during a move.** An expression changes before or after a fast move
  of the body, not in it
  ([Twelve basic principles of animation](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation);
  Johnston's rules).
- **No twins.** Thomas and Johnston warned against a figure "whose left and
  right sides mirrored each other, and looked lifeless and dull" (the same
  article).

A caution on staggering: with action units switched on one after another,
recognition was only "marginally above random", against above chance when
they built up together
([Ochs, Niewiadomski and Pelachaud](https://people.ict.usc.edu/~gratch/CSCI534/Readings/ACII-Handbook-VHexpression.pdf),
on Malatesta's study). The craft's offsets are a few frames, not stages.

![From joy to anger: every feature at once, and the brows first](facial-emotions/transition.svg)

*A change is a mix too: its middle frames are faces of two emotions. Faded
evenly, the middle of joy to anger is nobody's face. With the brows first,
each frame is a face, but the middle one, angry brows over a smile, reads
as gloating: the figure staggers far more than the craft does, to show it.
A change is short, or passes through a blink, when its middle should not be
read.*

## 7. Best practices

1. **Describe the face in features, not in pictures**: brows, lids, gaze,
   mouth, each a few numbers. Emotions, speech and blinks then meet on
   numbers (1.1).
2. **Give the brows and the mouth the most range.** They carry the meaning
   on a simple face (1.2).
3. **Give each emotion a strength of its own**, not a place on a shared
   axis: two that mix must both be present (3.2, point 6).
4. **Let each feature come in on its own curve** of the emotion's strength.
   A scaled pose is the baseline; staged features make each level a face
   (2.3, 2.4).
5. **Use about five levels.** Finer ones are not seen, and a face at a
   third of its range is already recognised (2.2).
6. **Stop short of the maximum.** The top of the range looks less natural
   (2.2).
7. **Mix by features, never by whole faces.** For each feature decide who
   has it: by region, or by priority (4.1, 4.2).
8. **Tell "no opinion" from "neutral".** An emotion that says nothing about
   the gaze must not pull it to the middle (4.3).
9. **Correct the pairs that matter**, where two emotions move the same
   feature, and leave the rest to the rule (4.4).
10. **Draw the mixes you name.** A mix that has a name (sly, bittersweet)
    is checked by eye, as its own face (4.5, 1.3).
11. **Allow asymmetry.** One brow, one lip corner, a glance: suspicion and
    a smirk are made of them (4.6).
12. **Decide who owns the mouth while a character speaks** (5).
13. **Hold every number in its range**, and bend rather than clip (4.7).
14. **Change feature by feature, eyes first, by a few frames**, at the
    emotion's own speed, and not during a fast move (6).
15. **Add a sign when the face cannot say it** (1.3).

## 8. What is not known

- **No study compares the methods.** The one study of how blends are
  perceived (Mäkäräinen et al.) tested the sum alone. Arya et al. compared
  their rules with a weighted mean on few faces. The region methods rest on
  Ekman's and Bassili's descriptions, not on a test against the sum.
- **Intensity is less non-linear than the craft says.** On photographs
  perceived strength is linear in the movement. The curve is found on
  schematic faces, and the staged features come from descriptions, from
  McCloud's drawings and from Du's counts, not from a perception test.
- **Mixed faces are hard to read at all.** Blended emotions "are difficult
  to recognize as such, and people tend to rate them as belonging to an
  extreme" (Arellano et al., as quoted by Broekens et al.), and of
  McCloud's twenty-one faces readers named about six as he did. In a
  cartoon the story and the words around a face do much of the work (my
  reading).
- **Suspicion has no measured face.** Its drawing is a convention (4.6).
- **Shyness has no measured face in adults.** What is drawn is
  embarrassment's display, and half of that is the head and the hand
  (1.4).
- **Not opened**, and cited only through others: Breazeal's 2003 paper on
  Kismet's readability, Albrecht et al.'s "Mixed feelings" (2005), the
  Emotion Disc (Ruttkay et al., 2003), Saldien et al. on the robot Probo,
  Yang and Jia's maximum rule, McCloud's book itself, and Blender's and
  Moho's manuals.

## 9. For the cartoons

My reading of the above against what was asked and what the cartoons have
now. It decides nothing: a step's design is settled in chat.

### 9.1 What was asked

On 2026-11-28, when the plan for the feature was drafted:

- a fixed list of emotions, which the plan names: joy, sadness, anger,
  fear, surprise, disgust, suspicion and shyness;
- a line of a script gives a character a set of them, each with a weight
  from 0 to 1 (joy 0.6 with suspicion 0.8), written by the AI that writes
  the scenario;
- the face only: no pose, no voice;
- new art is fine;
- a face changes gradually: one character's smile grows while another
  speaks.

So an emotion is a state that stays until a line changes it, and any of the
list at any strengths must make one face.

### 9.2 What the faces have

Checked in `cartoons/src/` on 2026-11-29.

- A shape is a `rect` or an `ellipse`: a place, a size, a colour. It cannot
  turn and it cannot curve (`library.ts`).
- `eyes` is one list of shapes, the whites and then the pupils, told apart
  by their order alone. A blink squashes all of them towards their middle
  line (`blink`, `picture.ts`).
- `mouth` is one flat ellipse that grows downwards with the voice
  (`openMouth`).
- There are no brows, no lids and no cheeks.
- A character's width counts every shape of every part (`widthOf`,
  `places.ts`): art wider than the body moves who may stand where.
- A state that stays has a model, the arm's pose: the check remembers it,
  and the picture eases from the old one to the new.
- A script can already make a change last through another's line, with
  `takes=prev.length`. A fitted action, and `arrive`, are held between half
  and twice the action's own pace.

### 9.3 What each feature must do

| Feature | What the research asks of it | Today |
| --- | --- | --- |
| Brows | height and slant, each side on its own: the first carrier (1.2) | none; a shape can move and grow, but not slant |
| The mouth's form | corners up or down, width, one corner higher (1.1) | an ellipse cannot curve |
| The mouth's opening | the voice's, as now (5) | there |
| Lids | cover part of an eye from above and from below, each eye on its own (1.2, 4.6) | a blink shrinks the pupil with the white: it is no lid |
| Gaze | the pupils moved within the whites (4.6) | the pupils are known only by their order |
| Cheeks | a blush, for shyness (1.4) | none |

The two features that carry the most, a brow's slant and a mouth's curve,
are the two the format cannot draw. Either the format gains them (a turn
for a shape, and a shape that curves), or the plugin draws the brows and
the mouth's curve itself, from where the library puts them.

### 9.4 The list on this face

What the research leads to expect of each. The sheet of faces will say.

| Emotion | Carried by | Expect |
| --- | --- | --- |
| Joy | the mouth's corners, then the lower lids | the easiest: read from the lowest strength (1.2) |
| Surprise | brows high, eyes wide, mouth a tall O | easy, and it needs no slant |
| Sadness | brows slanted, inner ends up; corners down | needs the slant; read fully only from about 40 % (2.2) |
| Anger | brows down in a V, eyes narrowed | needs the slant; read fully only from about 40 % (2.2) |
| Fear | brows high with inner ends up, eyes wide, mouth open and wide | hard at any strength, and close to surprise (1.2, 3.2) |
| Disgust | the nose | the weakest: there is no nose, and mixed with anger it is seen as anger (1.1, 3.2) |
| Suspicion | one brow up and one down, lids narrowed, a glance sideways | needs each side on its own; a convention, not a measured face (4.6) |
| Shyness | the eyes down and aside, a small smile with pressed lips, lids narrowed, a mark on the cheeks | no measured face in adults: it is embarrassment's, less the head and the hand; without the smile it reads as shame or sadness (1.4) |

### 9.5 The mixing

One emotion at a time is not what was asked. That leaves two of the
families of section 4:

| Option | What it gives | What it leaves out |
| --- | --- | --- |
| B. Grimace's priority formula (4.2) | any emotions at any strengths, from one table of priorities | a pair that moves the same feature may look wrong |
| C. B, and a corrective for a pair (4.4) | that pair mended | a correction to make for each such pair |

Eight emotions make 28 pairs, and nobody draws 28. B covers them all with
one formula, and it is what a 2D face of this kind has used. C is B grown
where a pair asks for it, so B comes first. Which pairs ask is seen on a
sheet of faces: each emotion alone, one emotion in five steps, a pair that
pulls apart (joy with sadness), and a pair that pulls the same way (fear
with surprise). The toy face is C.

### 9.6 Over time

- **Ease the weights, not the picture.** Each emotion's strength goes from
  the old one to the new, and every frame's face is worked out from the
  strengths by the same rule as any mix. A fade from one drawn face to
  another is the linear mix of section 3.
- **A slow change shows every level.** A smile grown over six seconds
  passes through each strength, so each must be a face: features by stages
  (2.4).
- **A quick change hides its middle** (6). The arm's 0.3 s is of that kind.
- The research would also give each emotion its own pace (sadness slow,
  surprise fast) and the eyes a lead of a few frames (6). A first version
  needs neither.

### 9.7 While speaking and blinking

The mouth's opening is the voice's and its form the emotion's: two numbers
of one mouth (5). A blink over narrowed eyes multiplies what the lids left
open, and does not add to it (4.3).

### 9.8 What the research would tell a chat

- One or two emotions in a set: more are not read (3.2, 8).
- Strengths in steps of about 0.2: finer is not seen (2.2).
- 0.3 is already a clear face, and 1 is for the extremes (2.2).

### 9.9 Still open

- Whether the format gains a slant and a curve, or the plugin draws them.
- Whether a face at rest may change. Brows that are always there redraw
  every cartoon made so far. Brows that show only with a feeling leave them
  as they are, and emoji draw brows that way, only on the faces that feel
  (my observation). But then a brow comes in over a stretch of the
  strength (2.4), not at once.
- Whether an emotion that a line leaves out goes to 0 or stays as it was:
  "no opinion" against "neutral" (4.3).
- How a scene begins with a feeling.

## 10. Demonstrative materials

**In this repo** (`docs/facial-emotions/`):

| File | What it shows |
| --- | --- |
| [demo.html](facial-emotions/demo.html) | interactive: eight sliders, and the mean, the sum and the rules side by side, with every number |
| [poses.svg](facial-emotions/poses.svg) | eight emotions on sixteen numbers |
| [shyness.svg](facial-emotions/shyness.svg) | shyness by stages, and with joy |
| [intensity.svg](facial-emotions/intensity.svg) | a scaled pose against staged features |
| [cancel.svg](facial-emotions/cancel.svg) | joy with sadness: the mean cancels |
| [overdrive.svg](facial-emotions/overdrive.svg) | fear with surprise: the sum goes off the model |
| [joy-suspicion.svg](facial-emotions/joy-suspicion.svg) | the question's example, six ways |
| [transition.svg](facial-emotions/transition.svg) | a change as a mix |
| `make/` | what draws all of these: the toy face (`face-core.mjs`), the figures (`figures.mjs`) and the demo's page (`demo.template.html`) |

**To play with** (each page opened; none could be run during the research,
so whether it works in your browser is for you to see):

| What | Where |
| --- | --- |
| Grimace: a 2D face with six sliders, on McCloud's scheme | [grimace-project.net](https://grimace-project.net/), [source](https://github.com/grimace-project/grimace) |
| A 3D face with a slider for each ARKit shape | [three.js morph targets](https://threejs.org/examples/webgl_morphtargets_face.html) |
| A 2D face whose expressions mix additively | [Rive's Facial Expression Demo](https://rive.app/marketplace/669-1300-facial-expression-demo) |
| Faces mapped by action units | [Hume's FACS explorer](https://hume.ai/explore/facs) |

**To look at:**

| What | Where |
| --- | --- |
| Six emotions at four strengths, and all fifteen pairs | Grimace's documentation, figures 19 and 20 ([PDF](http://web.archive.org/web/20221006193657/http://www.grimace-project.net/assets/grimacedocu.pdf)) |
| A summed angry shout, before and after correctives | RigLogic, figures 14 and 15 ([PDF](https://cdn2.unrealengine.com/rig-logic-whitepaper-v2-5c9f23f7e210.pdf)) |
| Blendshapes as a cube's corners; in-between shapes | Lewis et al., figures 5 and 6 ([PDF](https://scribblethink.org/Work/Pdfs/blendshapes_MAIN.pdf)) |
| Faces in a space of valence and arousal | Pose space deformation, figures 6 and 7 ([PDF](https://www.scribblethink.org/Work/PSD/PSD.pdf)) |
| An averaged surprise-to-anger that looks wrong | Arya et al., figures 1 and 7 ([archived PDF](https://web.archive.org/web/2017/https://downloads.hindawi.com/journals/ijcgt/2009/462315.pdf)) |
| Anger with fear by facial areas | Niewiadomski and Pelachaud, figures 6 and 7 ([PDF](https://radoslawniewiadomski.github.io/papers/IJHCS10_niewiadomskietal_draft.pdf)) |
| Symmetric against asymmetric faces | Ahn et al., figure 5 ([PDF](https://infoscience.epfl.ch/record/187597/files/Ahn_AsymFace_preprint.pdf)) |
| The 21 compound faces as photographs | Du et al., its figures ([PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3992629/)) |
| Kismet's nine postures and its affect space | [the MIT page](https://groups.csail.mit.edu/lbr/sociable/facial-expression.html); a 40 s video is linked from [its emotions page](https://groups.csail.mit.edu/lbr/sociable/emotions.html) |
| Plutchik's wheel (public domain) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Plutchik-wheel.svg) |
| The circumplex of valence and arousal (CC BY-SA 4.0) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Circumplex_model_of_emotion.svg) |
| Expression sheets under free licences | [Harvett Fox, six expressions](https://commons.wikimedia.org/wiki/File:Harvett_Fox_-_Six_Facial_Expressions.jpg), [David Revoy's model sheets](https://commons.wikimedia.org/wiki/Category:Model_sheets_by_David_Revoy) |

**To watch** (GDC Vault; the pages loaded, free access not confirmed):

| What | Where |
| --- | --- |
| Chris Landreth, "Making Faces", 2023: observing faces, muscles, rigging | [gdcvault.com](https://gdcvault.com/play/1028944/Animation-Summit-Making-Faces-A) |
| BioWare, "Automated Emotion", 2010: combining libraries of facial animation by rule | [gdcvault.com](https://gdcvault.com/play/1012256/Automated-Emotion-Facial-Animation-in) |
| Adobe Character Animator: swapping eyes and mouths by trigger | [adobe.com](https://www.adobe.com/learn/adobe-character-animator/web/use-triggers-to-control-animation-behaviors) |
| AnimSchool: animating eyebrows (a lecture clip) | [blog.animschool.edu](https://blog.animschool.edu/2025/03/21/animating-eyebrows/) |

## 11. Sources

Opened in full unless marked.

**Describing and perceiving faces**

- Ekman, Friesen. *Unmasking the Face*. 1975 (Malor Books, 2003). The book;
  read from a copy, no link given.
- Ekman, Friesen. [A new pan-cultural facial expression of emotion](https://www.cs.columbia.edu/~julia/papers/ekman&friesen03.pdf). Motivation and Emotion, 1986.
- Tian, Kanade, Cohn. [Recognizing Action Units for Facial Expression Analysis](https://media-lab.ccny.cuny.edu/YLTCCNYHomepage/Publications/cmu-ri-tr-99-40.pdf). CMU-RI-TR-99-40, 1999. A description of FACS; the manual itself was not available.
- Du, Tao, Martinez. [Compound facial expressions of emotion](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3992629/). PNAS, 2014.
- [Facial Action Coding System](https://en.wikipedia.org/wiki/Facial_Action_Coding_System), [Emotion classification](https://en.wikipedia.org/wiki/Emotion_classification), [PAD emotional state model](https://en.wikipedia.org/wiki/PAD_emotional_state_model). Wikipedia.
- Larsen, McGraw, Cacioppo. [Can people feel happy and sad at the same time?](https://pubmed.ncbi.nlm.nih.gov/11642354/) JPSP, 2001. Abstract only.
- Larsen, McGraw. [Further evidence for mixed emotions](https://pubmed.ncbi.nlm.nih.gov/21219075/). JPSP, 2011. Abstract only.
- Etcoff, Magee. [Categorical perception of facial expressions](https://pubmed.ncbi.nlm.nih.gov/1424493/). Cognition, 1992. Abstract only.
- Young et al. [Facial expression megamix](https://pubmed.ncbi.nlm.nih.gov/9265872/). Cognition, 1997. Abstract only.
- Hess, Blairy, Kleck. [The intensity of emotional facial expressions and decoding accuracy](https://www.ursulakhess.com/resources/HBK97.pdf). J. Nonverbal Behavior, 1997.
- Calder et al. [Caricaturing facial expressions](https://pubmed.ncbi.nlm.nih.gov/10856740/). Cognition, 2000. Abstract only.
- Schyns et al. [Transmission of facial expressions of emotion co-evolved with their efficient decoding in the brain](https://pmc.ncbi.nlm.nih.gov/articles/PMC2680487). 2009. For Smith et al., 2005.
- Jack, Garrod, Schyns. [Dynamic facial expressions of emotion transmit an evolving hierarchy of signals over time](https://doi.org/10.1016/j.cub.2013.11.064). Current Biology, 2014. Abstract only.
- Yuki, Maddux, Masuda. [Are the windows to the soul the same in the East and West?](https://eprints.lib.hokudai.ac.jp/repo/huscap/all/22527/JESP43-2.pdf) JESP, 2007.
- Girard et al. [Reconsidering the Duchenne smile](https://pmc.ncbi.nlm.nih.gov/articles/PMC7193529). 2019.
- Ambadar, Cohn, Reed. [All smiles are not created equal](https://pmc.ncbi.nlm.nih.gov/articles/PMC2701206). J. Nonverbal Behavior, 2009.
- Rychlowska et al. [Functional smiles](https://pmc.ncbi.nlm.nih.gov/articles/PMC6056899/). Psychological Science, 2017. Abstract only.
- Rozin, Cohen. [High frequency of facial expressions corresponding to confusion, concentration, and worry](https://pubmed.ncbi.nlm.nih.gov/12899317/). Emotion, 2003. Abstract only.
- Senechal, Turcot, el Kaliouby. [Smile or Smirk?](https://www.affectiva.com/wp-content/uploads/2017/03/Smile_or_Smirk_Automatic_Detection_of_Spontaneous_Asymmetric_Smiles_to_Understand_Vi.pdf) Affectiva.

**Shyness and embarrassment**

- Keltner. [Signs of appeasement: Evidence for the distinct displays of embarrassment, amusement, and shame](https://greatergood.berkeley.edu/dacherkeltner/docs/keltner.embarrassment.jpsp.1995.pdf). JPSP, 1995.
- Keltner, Buswell. [Embarrassment: its distinct form and appeasement functions](https://greatergood.berkeley.edu/dacherkeltner/docs/keltner.buswell.psychbull.1997.pdf). Psychological Bulletin, 1997.
- Cordaro et al. [The Recognition of 18 Facial-Bodily Expressions Across Nine Cultures](https://pmc.ncbi.nlm.nih.gov/articles/PMC6901814). Emotion, 2019.
- Colonnesi et al. [Social Anxiety Symptoms in Young Children](https://pmc.ncbi.nlm.nih.gov/articles/PMC5487817). J. Abnormal Child Psychology, 2017. And [What coy smiles say about positive shyness in early infancy](https://www.dare.uva.nl/id/910f6db9-8c42-49be-8d7d-3b1f3b07bed4). Infancy, 2013. Abstract only.
- Reddy. [Coyness in early infancy](https://researchportal.port.ac.uk/en/publications/coyness-in-early-infancy/). Developmental Science, 2000. Abstract only.
- Draghi-Lorenz, Reddy, Morris. [Young infants can be perceived as shy, coy, bashful, embarrassed](https://researchportal.port.ac.uk/en/publications/young-infants-can-be-perceived-as-shy-coy-bashful-embarrassed/). Infant and Child Development, 2005. Abstract only.
- Chung, Robins. [How embarrassment and shame are recognised in the United States and Korea](https://pmc.ncbi.nlm.nih.gov/articles/PMC4550404). PLoS One 10(8), e0136411, 2015. The link's words are mine, not the title.
- Tracy, Matsumoto. [The spontaneous expression of pride and shame](https://pmc.ncbi.nlm.nih.gov/articles/PMC2575323). PNAS, 2008.
- Dijk, de Jong, Peters. [The remedial value of blushing in the context of transgressions and mishaps](https://cris.maastrichtuniversity.nl/en/publications/the-remedial-value-of-blushing-in-the-context-of-transgressions-a/). Emotion, 2009. Abstract only.
- [Blushing lines](https://japanesewithanime.com/2020/03/blushing-lines.html). Japanese with Anime, 2020. Emojipedia. [Flushed Face](https://emojipedia.org/flushed-face). [Shyness](https://en.wikipedia.org/wiki/Shyness). Wikipedia.

**Schematic and robot faces**

- McKelvie. [The meaningfulness and meaning of schematic faces](https://doi.org/10.3758/BF03212402). Perception and Psychophysics, 1973.
- Lundqvist, Esteves, Öhman. [The face of wrath: critical features for conveying facial threat](https://doi.org/10.1080/026999399379041). Cognition and Emotion, 1999. Abstract only. And [the 2004 study](https://ciencia.ucp.pt/en/publications/the-face-of-wrath-the-role-of-features-and-configurations-in-conv/).
- Neth, Martinez. [A computational shape-based model of anger and sadness](https://pubmed.ncbi.nlm.nih.gov/20510267/). Vision Research, 2010. Abstract only.
- Bartneck, Reichenbach. [Subtle emotional expressions of synthetic characters](https://www.bartneck.de/publications/2005/subtleEmotionalExpressionsSyntheticCharacters/bartneckReichenbachIJHCS2005.pdf). IJHCS, 2005.
- Kalegina et al. [Characterizing the Design Space of Rendered Robot Faces](https://hcrlab.cs.washington.edu/assets/pdfs/2018/kalegina2018hri.pdf). HRI, 2018.
- Breazeal. [Regulation and Entrainment in Human-Robot Interaction](https://web.media.mit.edu/~cynthiab/Papers/Breazeal-IJRR02.pdf). IJRR, 2002. Kismet's pages: [facial expression](https://groups.csail.mit.edu/lbr/sociable/facial-expression.html), [emotions](https://groups.csail.mit.edu/lbr/sociable/emotions.html).
- The eyes of Anki's Vector, as its community worked them out: [eye animation](https://randym32.github.io/Anki.Vector.Documentation/tools/Eye%20animation.html). Brow, gaze, cheeks, openness; partly inference.

**Virtual agents: mixing and intensity**

- Ochs, Niewiadomski, Pelachaud, Sadek. [Intelligent expressions of emotions](https://radoslawniewiadomski.github.io/papers/ACII05_ochsetal.pdf). ACII, 2005.
- Bevacqua, Mancini, Niewiadomski, Pelachaud. [An expressive ECA showing complex emotions](https://radoslawniewiadomski.github.io/papers/AISB06_bevacquaetal.pdf). AISB, 2007.
- Niewiadomski, Pelachaud. [Fuzzy Similarity of Facial Expressions of Embodied Agents](https://radoslawniewiadomski.github.io/papers/IVA07_niewiadomskietal.pdf). IVA, 2007.
- Niewiadomski, Pelachaud. [Affect expression in ECAs: application to politeness displays](https://radoslawniewiadomski.github.io/papers/IJHCS10_niewiadomskietal_draft.pdf). IJHCS, 2010. Author's draft.
- Ochs, Niewiadomski, Pelachaud. [Facial Expressions of Emotions for Virtual Characters](https://people.ict.usc.edu/~gratch/CSCI534/Readings/ACII-Handbook-VHexpression.pdf). Oxford Handbook of Affective Computing. A survey.
- Bui, Heylen, Nijholt, Poel. [On Combining the Facial Movements of a Talking Head](https://citeseerx.ist.psu.edu/document?repid=rep1&type=pdf&doi=be9368a95fcfd409de7d43cde754f23ade7bcc14). The sister paper of "Combination of facial movements on a 3D talking head", CGI 2004 ([record](https://research.utwente.nl/en/publications/9d622740-b1b8-4d7f-ba3e-daf61b4267f1), abstract only).
- Bui. [Creating Emotions and Facial Expressions for Embodied Agents](https://ris.utwente.nl/ws/portalfiles/portal/6043331/thesis_The_Duy_Bui.pdf). PhD thesis, Twente, 2004.
- Tsapatsoulis, Raouzaiou, Kollias, Cowie, Douglas-Cowie. [Emotion Recognition and Synthesis Based on MPEG-4 FAPs](https://ktisis.cut.ac.cy/bitstreams/081a7946-2b15-4e23-96dd-af711db39b32/download). In *MPEG-4 Facial Animation*, 2002.
- Paradiso. [An Algebra for Combining MPEG-4 Compliant Facial Animations](https://www.ercim.eu/publication/Ercim_News/enw50/paradiso.html). ERCIM News, 2002. The short article.
- Arya, DiPaola, Parush. [Perceptually Valid Facial Expressions for Character-Based Applications](https://doi.org/10.1155/2009/462315). 2009. Read from [an archived copy](https://web.archive.org/web/2017/https://downloads.hindawi.com/journals/ijcgt/2009/462315.pdf).
- Courgeon, Martin, Jacquemin. [User's Gestural Exploration of Different Virtual Agents' Expressive Profiles](https://ifaamas.csc.liv.ac.uk/Proceedings/aamas08/proceedings/pdf/paper/AAMAS08_0377.pdf). AAMAS, 2008.
- Broekens, Qu, Brinkman. [Dynamic Facial Expression of Emotion Made Easy](https://arxiv.org/pdf/1211.4500). arXiv, 2012.
- Mäkäräinen, Kätsyri, Takala. [Perception of basic emotion blends from facial expressions of virtual characters: pure, mixed, or complex?](http://wscg.zcu.cz/WSCG2018/2018-papers/!!_CSRN-2802-17.pdf) WSCG, 2018.
- Ahn, Gobron, Thalmann, Boulic. [Asymmetric Facial Expressions: Revealing Richer Emotions for Embodied Conversational Agents](https://infoscience.epfl.ch/record/187597/files/Ahn_AsymFace_preprint.pdf). Preprint.

**Rigs, engines and tools**

- Lewis, Anjyo, Rhee, Zhang, Pighin, Deng. [Practice and Theory of Blendshape Facial Models](https://scribblethink.org/Work/Pdfs/blendshapes_MAIN.pdf). Eurographics STAR, 2014. DOI 10.2312/egst.20141042.
- Lewis, Cordner, Fong. [Pose Space Deformation](https://www.scribblethink.org/Work/PSD/PSD.pdf). SIGGRAPH, 2000.
- Epic Games. [Rig Logic: Runtime Evaluation of MetaHuman Face Rigs](https://cdn2.unrealengine.com/rig-logic-whitepaper-v2-5c9f23f7e210.pdf). 2022. [Its repository](https://github.com/EpicGames/openriglogic).
- Autodesk Maya. [Combination targets](https://help.autodesk.com/cloudhelp/2017/ENU/Maya/files/GUID-7B04F045-71F2-491D-8C2A-18B3DB1AA1F4.htm), [their options](https://help.autodesk.com/cloudhelp/2017/ENU/Maya/files/GUID-2BB492B9-4056-4877-A667-8ED43621CFB2.htm), [in-between targets](https://help.autodesk.com/cloudhelp/2018/ENU/MayaLT-CharacterAnimation/files/GUID-FF40A342-2F43-42C5-A8C9-8C5E3D91B565.htm).
- Apple. [ARFaceAnchor.blendShapes](https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapes). Ozel. [ARKit to FACS cheat sheet](https://melindaozel.com/arkit-to-facs-cheat-sheet/).
- VRM Consortium. [VRM 1.0, expressions](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/expressions.md).
- Live2D. [Expressions in the SDK](https://docs.live2d.com/en/cubism-sdk-manual/expression), [Facial Expression Mechanism](https://docs.live2d.com/en/cubism-editor-manual/facial-expression-system/), [Setting and exporting expressions](https://docs.live2d.com/en/cubism-editor-manual/setting-and-exporting-facial-expressions/), [Blend shapes](https://docs.live2d.com/en/cubism-editor-manual/blend-shape/).
- Rive. [States and blends](https://rive.app/docs/editor/state-machine/states), [how Duolingo's Lily is layered](https://rive.app/blog/duolingo-s-ai-powered-video-call-brings-lily-to-life).
- Spine. [Applying animations](https://esotericsoftware.com/spine-applying-animations).
- Toon Boom Harmony. [Grid Wizard](https://docs.toonboom.com/help/harmony-20/premium/master-controller/about-grid-wizard.html), [master controller wizards](https://docs.toonboom.com/help/harmony-22/premium/master-controller/about-master-controller-wizards.html).
- Unity. [2D blend trees](https://docs.unity.com/en-us/engine/current/manual/animation-section/animation-mecanim/animation-animator-controller/animation-state-machines/animation-blend-trees/blend-tree-2dblending), [animation layers](https://docs.unity3d.com/2022.3/Documentation/Manual/AnimationLayers.html). Unreal. [Blend spaces](https://dev.epicgames.com/documentation/unreal-engine/blend-spaces-in-unreal-engine), [blend nodes](https://dev.epicgames.com/documentation/unreal-engine/animation-blueprint-blend-nodes-in-unreal-engine).
- Johansen. [Automated Semi-Procedural Animation for Character Locomotion](https://runevision.com/thesis/rune_skovbo_johansen_thesis.pdf). Master's thesis, Aarhus, 2009. And [Animancer's mixers](https://kybernetik.com.au/animancer/docs/manual/blending/mixers), which names Unity's blend types by it.
- Edwards, Landreth, Fiume, Singh. [JALI: An Animator-Centric Viseme Model for Expressive Lip-Synchronization](https://dgp.toronto.edu/~elf/JALISIG16.pdf). SIGGRAPH, 2016.
- Pumarola et al. [GANimation](https://arxiv.org/abs/1807.09251). ECCV, 2018. A learned face driven by action units; a pointer only.

**Cartoons and the craft**

- McCloud. *Making Comics*. 2006, chapter 2. The book; not online.
- Stamenković, Tasić, Forceville. [Facial expressions in comics: an empirical consideration of McCloud's proposal](https://pure.uva.nl/ws/files/36481007/1470357218784075.pdf). Visual Communication, 2018.
- Spindler, Fadrus. Grimace: [the site](https://grimace-project.net/), [about](https://grimace-project.net/about), [the library](https://github.com/grimace-project/grimace), [its documentation](http://web.archive.org/web/20221006193657/http://www.grimace-project.net/assets/grimacedocu.pdf) and [Spindler's thesis](http://web.archive.org/web/20190828155848/http://www.grimace-project.net:80/assets/affectivespaceinterfaces.pdf), both from the Wayback Machine.
- [Twelve basic principles of animation](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation). Wikipedia, for Thomas and Johnston's *The Illusion of Life*, 1981.
- Levin. [Johnston's Rules of Expressions for Eyes](https://flong.com/archive/blog/2009/johnstons-rules-of-expressions-for-eyes-and-time-travel/index.html). 2009.
- AnimSchool. [Animating Eyebrows](https://blog.animschool.edu/2025/03/21/animating-eyebrows/). 2025.
- Emojipedia. [Face with Raised Eyebrow](https://emojipedia.org/face-with-raised-eyebrow), [Smirking Face](https://emojipedia.org/smirking-face), [Emoji Kitchen](https://emojipedia.org/en/emoji-kitchen).
- Daniel. [Feeling all the feels? There's an emoji sticker for that](https://blog.google/products/android/feeling-all-the-feels-theres-an-emoji-sticker-for-that/), and [the update of December](https://blog.google/products/android/emoji-kitchen-new-mashups-mixing-experience/). Google, 2020.
- [Manga iconography](https://en.wikipedia.org/wiki/Manga_iconography), [The Lexicon of Comicana](https://en.wikipedia.org/wiki/The_Lexicon_of_Comicana). Wikipedia.

**Change over time**

- Krumhuber, Skora, Hill, Lander. [The role of facial movements in emotion recognition](https://discovery.ucl.ac.uk/10174951/2/Krumhuber_The%20role%20of%20facial%20movements%20in%20emotion%20recognition_AAM2.pdf). Accepted manuscript.
- Cosker, Krumhuber, Hilton. [Perception of linear and nonlinear motion properties using a FACS validated 3D facial model](https://doi.org/10.1145/1836248.1836268). APGV, 2010. Abstract only.
- Kamachi et al. [Dynamic properties influence the perception of facial expressions](https://pubmed.ncbi.nlm.nih.gov/11515959/). Perception, 2001. Abstract only.
- Ambadar, Schooler, Cohn. [Deciphering the enigmatic face](https://pubmed.ncbi.nlm.nih.gov/15869701/). Psychological Science, 2005. Abstract only.
- Schmidt, Ambadar, Cohn, Reed. [Movement differences between deliberate and spontaneous facial expressions](https://pmc.ncbi.nlm.nih.gov/articles/PMC2668537). J. Nonverbal Behavior, 2006.
