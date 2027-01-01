# Media Hues: one system

**Idea.** "Colouring your growth": the hues of the logo pull colour into the page. An astronaut in a white desert brings the headline down from the sky. The whole page stays in that desert: a white sky that is the page itself, sand at the foot of the scenes, large thin type in ink, white cards. The same astronaut walks from idea to launch, listens beside the questions and walks on at the end.

**Logo.** MEDIA thin, HUES bold, the E as three bars: red `#d2482f`, violet `#8b3d9f`, blue `#1f38d3` (`tools/logo.py` draws `images/logo.svg`, `logo-white.svg`, `icon.svg`). While the page loads the bars fill up; then the name glides into the header. Over dark films the bars are lighter, over coral they are ink. The three bars alone are the small sign: browser tab, arm badges.

**Opening.** One pinned stage (`#home`) with three screens and one astronaut, a single camera shot. First the desert: the astronaut looks about, finds the sky empty, looks up and calls the headline down with one hand: the letters fall one after another as his hand passes them and land with a small bounce, the Earth (the o of growth) drops last and its landing runs through the line, then colour spreads, and the text with "Send a brief" appears. That takes about five seconds and runs faster when somebody scrolls. Then scrolling moves the camera: the astronaut lets go of the rope, words and sand leave, and the camera comes close. No water, no flowers, no cut. `js/walk.js` ties the page to the picture.

**Numbers.** The camera ends beside the astronaut, large on the left, the name printed on the sleeve. Title and three columns between hairlines on the right: 10, 300 and 28 dots, all of one size: ink, coral, apricot. On upright screens the title stands beside the helmet and the figures below.

**Full-service agency.** Scrolling on, the camera goes round to the front and the five services come up as cards in one line. The astronaut stands behind the last one, a hand on the fourth card and one on the fifth. On phones the cards are rows of one sheet and the astronaut leans on its top edge.

**Colour.** Ground `#fdfdfc` (the sky), sand `#e3cba9`, ink `#14213a` for text and buttons, `#5e6370` grey text, `#dcdee3` hairlines. The spectrum of the headline (`--spectrum`) appears three times only: in the headline, on "hues" and on "grow". The three solid hues of the logo, red `#cb432a`, violet `#8b3d9f` and blue `#1f38d3`, belong to the three founders. Coral `#f36c4c` and apricot belong to the dots of the numbers, the six things on the planet and the fill of a pressed button.

**Type.** Red Hat Display for everything. Section headings are large and light (450, tracking -.045em), names and card titles 600, reading 400. Sizes: `--head` for section headings, `--mid` for leading sentences, 1.0625rem for reading.

**Layout.** One outer margin (`--edge`). Hairlines between rows (projects, steps, questions). White cards with one soft blue shadow for services, quotes and brands, `#e6e7ec` border. Pictures have round corners, 18 to 30px.

**Pictures.** The client's own work keeps its colours. The founders are their own photographs in black and white, cut out, faces and clothes untouched. Astronaut and dunes are photographed in the scene of the opening (see Studio).

**Selected work.** One large picture, the three projects as a list beside it. Pointing at a project, or scrolling on, opens its picture; moving across the picture leafs through its photographs. On phones each project has its own picture.

**Films.** The only full-screen pictures, in three depths: the window moves with the page, the film far behind it at a quarter of that pace while it comes slowly nearer, the title a little ahead. No other transition here. Upright screens get upright films, cut around the subject.

**People.** No desert here. The three bars of the E in the logo stand under the title, slide apart and open into three panels: red, violet and blue, one hue for each founder. The founders, in black and white, come up out of their panel, the head above its edge. Scrolling (or pointing) makes one panel after the other wide; at the end all three are equal and the sentence takes the place of the title. On phones the panels stay three bars, one above the other, like in the logo. `stand` and `lay` in `js/site.js`.

**Plays by itself.** People and "From idea to launch" glide on at a walking pace when nobody scrolls, and stop at the last picture (`rides` in `js/site.js`). Wheel, finger and keys take over at once, a click or tap makes it stay, scrolling back is left in peace, and a hard turn of the wheel comes to rest once at "Read". Not with reduced motion.

**Words.** Two white cards with a photograph inside. Quotes are the clients' own words, unchanged, and light up word by word.

**Brands.** The logos in black on white cards, two rows that roll against each other and pick up the pace of the page.

**From idea to launch.** The back of a planet of sand fills the foot of the screen (`js/globe.js`). The astronaut walks over it from one thing to the next, leaving prints; things that are passed sink into the sand. The step stands large in the sky, all six names on the sand.

**Questions.** The astronaut from the front on the left, the questions as lines on the right.

**The end.** Low: the question in the sky, one button, the astronaut walking away, one line of small print on the sand.

**Motion.** GSAP with ScrollTrigger and SplitText. Every arrival follows the pace of the scroll: scroll fast and it finishes fast, so nothing is missed (`tell` in `js/site.js`). Buttons fill with a dot from where the pointer came in and give a little when pressed. Clients' sentences light up word by word. The planet follows the scrollbar directly. With reduced motion everything stands still and all content is visible.

**Glass.** Only the header, which appears as the wordmark arrives in it.

**Writing.** Plain and short, sentence case. Every line says something that can be checked: who does it, what you get, when. One main action everywhere, "Send a brief", with the promise beside it: a strategist replies within one working day. No labels above headings but the one "FAQ", no figures we cannot support, client quotes unchanged, no long dashes. The headline is pictures of letters in the scene and a real `h1` in the page.

## Studio
`node tools/_studio.mjs tools/studio.list.js`, then `python tools/_studio.py`: photographs astronaut and dunes from any side on a transparent ground, for `images/scene/{face,away,away-tall}.webp`. Do this again after the suit or the sand has changed.

## Phones: no empty band
The screen of a phone grows when the browser's bars slide away. Every pinned screen (opening, people, planet) is `100lvh` tall, and what stands at its foot is lifted by `--bars`, the part still hidden. The opening keeps its framing (`hs` in `js/main.js`) and shows more sand below. On phones nothing is stretched to a screen height: the client pages are as tall as their words, and the films follow the work at once. Test both states: `SV=.83 node tools/_site.mjs w412x862 …` (bars away) and `SV=.83 DV=.83 LV=1.206 … w412x715` (bars shown).

## Films and glass (last set)
Films: the film runs against the page (22vh either way) and pulls back from 1.6 to 1.16 as its window fills the screen; titles fly ahead by 42vh, the line beside them by 74vh on wide screens. The zoom must always cover the shift (test: `reference/_i20.js`).
Header: clear liquid glass on every size. In Chromium a lens bends and splits the light at the rim and frosts only the middle, so the words stay readable; Safari and Firefox get blur, rim light and shine. The light on the rim (`--sun`) wanders with the scroll. The phone menu is a sheet of the same glass.

## The desert (v14)
All of it is code; no film, no bought model.
- The astronaut is made with numpy alone, in five steps: `python tools/man.py 1.2` (sculpt), `python tools/skin.py 4096` (unfold), `python tools/pack15.py -m` (model), `python tools/paint.py` (colour, seams and fine folds, about three minutes), `python tools/pack15.py -t` (sheets). `tools/sheet.webp` is the character sheet it follows; `tools/views.py` reads light and folds from its seven views. Broad folds are sculpted, fine ones lie in the relief sheet (`textures/high-*.webp`), the weave comes from the browser. pack15 gives the files new names and writes them into `js/suit.js`, which puts the suit on 21 bones: hands and feet are told where to be, fingers bend.
- `js/desert.js`: dunes (`DUNES`), light, planet, sand under the boots, and the performance (`compose`, a GSAP timeline). `js/rope.js`: a rope of 72 points that fall, swing and pull straight. `js/letters.js`: the headline as real text (`#says`), so it is sharp at every zoom; each letter follows the planet on its own spring.
- The layout is worked out in pixels of the page (`resize`), so text and picture fit at every size. On upright screens he stands right above the text.
- `textures/earth-*.webp` comes from `tools/earth.py`: coastlines written as coordinates.
- With reduced motion the finished picture stands still. Without WebGL or scripts `images/scene/first*.webp` stands in (`node tools/_still.mjs`, `python tools/_still.py`).

## Light and surfaces (v15)
- `js/bake.js`: worked out by the graphics chip while loading, nothing to download: the map of the sand, the weave of the cloth, and the whole desert with sky and clouds as the visor mirrors it (`AROUND`).
- The dunes are lit once, 3840 wide, and kept as a picture on the grid (`Sand.print`); each frame only adds shadow, footprints, wind and mist. Every dot works out the exact slope of the dunes (`DUNE`, the twin of `dune()`: change both). Change their look in `Sand.light`.
- `js/light.js`: the colour of the page (`PAPER`), and mist along the line of sight. On a white page light cannot be added, so the glow round the headline is a tint, made with CSS.
- Suit: painted sheet with seams and occlusion, relief sheet and weave turned into real slopes, matt cloth, gold visor (see v16), the logo printed straight into the cloth of both sleeves (no plate, no border: weave, folds and shade go through it), taken from the logo in the page.
- Arms: one chain from shoulder to glove. The hand swings round the shoulder in an arc, the elbow follows without ever flipping, the forearm takes half of the glove's turn, and near full stretch the arm gives way softly.
- Visor: a mirror like water. Dunes and clouds are mirrored from where they really are and slide past as the astronaut moves (`uSlide`), gloves, rope, planet and chest too, and at the numbers and services the sheets that stand opposite (`opposite` in `js/mirror.js`). Only the broad light turns with the camera (`uFace`), so the shade of the gold stays the same.
- Scrolling: desert, numbers and services are three stops (`stops`, `go`, `next` in `js/site.js`). One turn of the wheel, swipe or key goes to the next one and the camera makes the whole way by itself; after the services the page scrolls freely. Not with reduced motion.
- Camera: `views` in `js/desert.js` sets the three positions, `between` joins them. The canvas lies over the page and is transparent; invisible planes in the scene stand where the cards are, so the astronaut can be behind a card with the hands in front. The times are in the timeline `flight` in `js/site.js`, counted in screens of scrolling.
- Small graphics chips: the show runs at reduced sharpness, at rest it is drawn in full sharpness about 40 times a second. Strong ones draw up to 3840 wide. `?4k` forces that (for pictures; slow on small chips).
- In shaders only `textureLod` inside an `if`: other lookups make the driver run both sides, everywhere.

## Effects and levels (v16)
- Every effect has a switch and a strength in `js/fx.js`. http://localhost:5174/?dev opens a panel with all of them, the three levels, three tone curves and the frame rate (`js/dev.js`, this computer only). Rule: an effect that cannot be seen goes out. Tried and taken out: loose rope fibres, heat mirage strip, blur of the far dunes, specks in the air.
- Levels (`grade` in `js/desert.js`): high, medium, low. A small graphics chip starts low, a strong one high; `frame` in `js/main.js` goes down a level when pictures take longer than 21 ms for a while, and only then draws fewer pixels.
- Visor: `glass` in `js/suit.js` for the gold, `js/mirror.js` for what stands close (gloves, chest, rope, planet, headline): six small pictures round the helmet, one or two renewed per frame on high, once on the others.
- `js/after.js`: ambient occlusion, a little grain. Uses the composer of pmndrs "postprocessing" 6.37.8, cut down to 12 KB (packed) by `tools/shake.py`; loaded on strong chips only.
- Tone curve: Khronos Neutral, applied once, inside the materials. ACES and AgX turned the sand grey.
- Dunes dissolve into the page towards the skyline (`melt` in `Sand`). No comments with // inside the one-line shaders: they switch off the rest of the line.

## Loading
Everything overlaps: `index.html` asks for the model, the Earth and (on touch screens) the small sheets at once; after a rebuild their names there must match `js/suit.js` and `js/desert.js`. `begin` in `js/desert.js` lets the graphics chip prepare its programs with a stand-in shape while the files come down; the shadow and finishing programs are prepared under the conditions they are drawn in, otherwise they are made twice. Pictures below the opening have low priority, the posters of the films come last.

## Still pictures
`node tools/_still.mjs`, then `python tools/_still.py`, (with `GPU=--force_high_performance_gpu` on a laptop with two graphics chips) draw the pictures for devices without 3D from the scene itself: `images/scene/first*.webp`, `numbers.webp` and `images/share.jpg`.

`index.html`, `css/site.css` and `js/site.js` are edited directly. The old generators `tools/_v13.py` and `_build12.py` would overwrite them and must not be run.

**Clarity.** The astronaut has to be as crisp as the founders: clean white cloth, deep folds, a firm outline against the white page (`cloth` in `js/suit.js`). Pictures are drawn with every pixel the screen has; only small graphics chips walk in with at least 80 % and turn to 100 % as soon as the astronaut stands (`js/main.js`). After a change of the suit take the pictures for the planet again (`tools/_studio.mjs`, `tools/_studio.py`).

## "From idea to launch": what to turn to tune it
The astronaut walks on the planet with the same jointed body as the opening (`js/globe.js`, `js/stride.js`, `js/gait.js`). Everything is driven by time, not by the scroll position: scrolling only moves the goal.
- `js/stride.js`: `CRUISE`, `FAST` (steps per second, slow walk and the fastest it will go when the visitor jumps far), `SPEEDUP`, `SLOWDOWN`, `READY`, `ROLL`, `SWING`, `CLOSE` (how long the last step and the settling take), `HIPS`, `TURN`; for the waiting body `BREATH` (in, out, pause), `SHIFT` (change of stance), `LOOK` (glances of the helmet), `GESTURE` (small gestures), and the arm clocks and amplitudes in `body()` (the numbers in `drift(...)`).
- `js/wind.js`: `WIND.BREEZE`, `PATCH` (how uneven the air is), `GUST` (strength), `FRONT` (how fast a gust crosses), `EVERY` and `LASTS` (seconds).
- `js/prints.js`: `PRINT.LIFE` (seconds for a print to fill to 1/e of its depth; about 2.3 times that is how long it stays plainly visible), `PRINT.WIND` (how fast edges are rounded).
- `js/globe.js`: grain counts (`NA` ground grains, `ND` gust streaks, `NE` haze, `NF` foreground, `DUST` pool; `Q` = 0.55 on touch screens), `gain` and `tone` of each layer in `sow()`, the boot shadows in `boots()` (shader), the body shadow (`uL` direction, blur in `shade()`, opacity `.40`), how deep a flat boot sinks (`0.011`) and how he leans on slopes (`0.45`, `0.30`), dust per step in `puff()`.
- With `prefers-reduced-motion` nothing moves: he stands grounded, no grains, no dust. A device that keeps 26 ms or more per picture for three seconds gets half the grains and a lighter pixel ratio (`slow` in `frame()`); the body is not simplified.
