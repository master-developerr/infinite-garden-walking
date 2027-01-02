# Media Hues: one system

**Idea.** "Colouring your growth": the hues of the logo pull colour into the page. An astronaut in a white desert brings the headline down from the sky. The whole page stays in that desert: a white sky that is the page itself, sand at the foot of the scenes, large thin type in ink, white cards. The same astronaut stands beside the numbers, behind the service cards, and walks from idea to launch.

**Logo.** MEDIA thin, HUES bold, the E as three bars: red `#d2482f`, violet `#8b3d9f`, blue `#1f38d3` (`tools/logo.py` draws `images/logo.svg`, `logo-white.svg`, `icon.svg`). While the page loads the bars fill up; then the name glides into the header. Over dark films the bars are lighter. The three bars alone are the small sign: browser tab. The red bar is the only red-orange on the page.

**Opening.** One pinned stage (`#home`) with three screens and one astronaut, a single camera shot. First the desert: the astronaut looks about, finds the sky empty, looks up and calls the headline down with one hand: the letters fall one after another as his hand passes them and land with a small bounce, the Earth (the o of growth) drops last and its landing runs through the line, then colour spreads, and the text with "Send a brief" appears. That takes about five seconds and runs faster when somebody scrolls. Then scrolling moves the camera: words and sand leave, and the camera comes close. No water, no flowers, no cut. `js/walk.js` ties the page to the picture.

**Numbers.** The camera ends beside the astronaut, large on the left, the name printed on the sleeve. Title and three columns between hairlines on the right: 10, 300 and 28 dots, all of one size: ink, violet, pink. On upright screens the title stands beside the helmet and the figures below.

**Full-service agency.** Scrolling on, the camera goes round to the front and the five services come up as cards in one line. The astronaut stands behind the last one, a hand on the fourth card and one on the fifth. On phones the cards are rows of one sheet and the astronaut leans on its top edge.

**Colour.** Ground `#fdfdfc` (the sky), sand `#e3cba9`, ink `#14213a` for text and buttons, `#5e6370` grey text, `#dcdee3` hairlines. Everything bright comes from one range, pink to blue: `#dc2f6c`, `#b8329b`, `#8b3d9f`, `#5b3bd0`, `#1f38d3`, `#2f7be6`, one for each step of "From idea to launch". The spectrum of the headline (`--spectrum`, pink to blue) appears three times only: in the headline, on "hues" and on "grow". Every section has a pale light of its own in rose, lilac or blue that fades into the next (`.hazes` in `css/pages.css`). **No orange, coral or apricot anywhere**, by the owner's wish; the sand, the sun on it and the gold of the visor are the only warm tones.

**Type.** Red Hat Display for everything. Section headings are large and light (450, tracking -.045em), names and card titles 600, reading 400. Sizes: `--head` for section headings, `--mid` for leading sentences, 1.0625rem for reading.

**Layout.** One outer margin (`--edge`). Hairlines between the columns of the numbers and above the steps. White cards with one soft blue shadow for services, people and projects. Cards have round corners, 18 to 30px. Large pale words (MEDIA, HUES, WORK) stand behind people and work and drift a little against the page; they are decoration and hidden from screen readers.

**Pictures.** The client's own work keeps its colours. The founders are their own photographs in black and white, cut out, faces and clothes untouched.

**Selected work.** A row of cards with the chosen one large in the middle. Nothing moves by a timer. On wide screens one scroll is one project: first the cards, then the three films, then the page goes on; upwards the same way back. Arrows, keys, a click on a side card or a swipe move the cards too; the middle card opens the project. Cards, counter, filter chips and pop-ups are all made from the list in `js/projects.js`: one more project there is one more card.

**Films.** The only full-screen pictures, in three depths: the window moves with the page, the film behind it at a quarter of that pace, the title a little ahead. No other transition here. Upright screens get upright films, cut around the subject.

**People.** Three equal white cards, one for each founder, the photograph in black and white with the head above the edge of the card, name and field below with a small dot: pink, violet, blue. They come up once when the row is reached (`js/pages.js`).

**Moves by itself.** Only the films, the wind in the desert and, on phones, the brands. The page moves only when the visitor scrolls; every scroll is then carried to its end.

**Words.** Two panes of liquid glass over a pale light. Quotes are the clients' own words, unchanged.

**Brands.** The clients' logos, all on canvases of the same size (`tools/tiles.py`), so that they are treated alike and none is ever stretched. On wide screens one still panel in seven equal fields, exactly as wide as the two quotes above it; the three colours of the logo run through all seven. On phones (up to 820 px) two rows of tiles drift past each other. Code: `.band` in `css/pages.css` and `js/site.js`.

**From idea to launch.** The back of a planet of sand fills the foot of the screen (`js/globe.js`). One scroll is one step: he walks the whole way to the next one, also when the scrolling has stopped, and never halts in between. Another scroll on the way sends the same walk further. He leaves footprints that slowly fill in, never ahead of him; scrolled back, the trail is taken back with him. Things that are passed sink into the sand, things to come rise out of it, and none of them ever comes near the bar of steps. The ripples of the sand travel with the wind, plainly to be seen, and thin sand runs over them, also while nobody scrolls. The step stands large in the sky in its own hue, all six names on the sand. Small text here stands on sand, so it is ink, or its hue mixed half with ink.

**Questions.** "What should we grow first?" with the button on the left, the questions as panes of liquid glass on the right, over the strongest light of the page.

**The end.** One low line: the mail address, the place, the small print. No picture.

**Motion.** GSAP with ScrollTrigger and SplitText. Every arrival follows the pace of the scroll: scroll fast and it finishes fast, so nothing is missed (`tell` in `js/site.js`). Buttons fill with a dot from where the pointer came in and give a little when pressed. On the planet the way covered is the walk; the wind, the ripples and the waiting body run on time. With reduced motion everything stands still and all content is visible.

**Glass.** The header, the two quotes and the questions. Nowhere else.

**Writing.** Plain and short, sentence case. Every line says something that can be checked: who does it, what you get, when. One main action everywhere, "Send a brief", with the promise beside it: a strategist replies within one working day. No labels above headings but the one "FAQ", no figures we cannot support, client quotes unchanged, no long dashes. The headline is pictures of letters in the scene and a real `h1` in the page.

## Studio
`node tools/stills.mjs`, then `python tools/stills.py`: takes the still pictures of the opening and of the numbers (`first*.webp`, `numbers.webp`) and the picture of a shared link (`images/share.jpg`) out of the running page, for visitors without WebGL, without scripts or with reduced motion. Run it again whenever the scene changes.

`node tools/_studio.mjs tools/studio.list.js`, then `python tools/_studio.py`: photographs astronaut and dunes from any side on a transparent ground, for `images/scene/away.webp`. It is the picture of the page for wrong addresses (`404.html`).

## Phones: no empty band
The screen of a phone grows when the browser's bars slide away. Every pinned screen (opening, planet) is `100lvh` tall, and what stands at its foot is lifted by `--bars`, the part still hidden. The opening keeps its framing (`hs` in `js/main.js`) and shows more sand below. On phones nothing is stretched to a screen height: the client pages are as tall as their words, and the films follow the work at once. Test both states: `SV=.83 node tools/_site.mjs w412x862 …` (bars away) and `SV=.83 DV=.83 LV=1.206 … w412x715` (bars shown).

**White and one straight line.** Every section is plain white (`--ground`); only the questions at the end have a coloured light. Everything begins on one line at the left and ends on one line at the right, `--edge` in `css/site.css`: headline, cards, quotes, brands, texts, foot; the astronaut beside the numbers keeps to it too. Only the films, the desert and the phone rows of brands run to the edge of the screen.

On phones the opening says one thing: headline, astronaut, one sentence of about 20 px, two buttons. The note beside the astronaut and the second sentence are for wide screens only. No text on a phone is smaller than 14 px.

## Films and glass (last set)
Films: page, film and title are moved by one hand (`hang` in `js/site.js`, right after the move of the page, by the clock of the picture itself). Do not give the film back to `animation-timeline: view()`: the browser then moves the film while the script moves the page, and now and then one picture shows them up to 29 px apart (measured 2027-01-02, test `reference/_pix.mjs`). The film keeps a size a little taller than its window and is never zoomed. How deep it looks: `DEPTH`; under a finger it is small, because there the script follows the browser.
Header: clear liquid glass on every size. In Chromium a lens bends and splits the light at the rim and frosts only the middle, so the words stay readable; Safari and Firefox get blur, rim light and shine. The light on the rim (`--sun`) wanders with the scroll. The phone menu is a sheet of the same glass.

## The desert (v14)
All of it is code; no film, no bought model.
- The astronaut is made with numpy alone, in six steps: `python tools/man.py 1.0` (sculpt), `python tools/drape.py` (the cloth hung on it), `python tools/skin.py 4096` (unfold), `python tools/pack15.py -m` (model), `python tools/paint.py` (colour, seams and fine folds, about three minutes), `python tools/pack15.py -t` (sheets). `tools/sheet.webp` is the character sheet it follows; `tools/views.py` reads light and folds from its seven views. Broad folds are sculpted, fine ones lie in the relief sheet (`textures/high-*.webp`), the weave comes from the browser. pack15 gives the files new names and writes them into `js/suit.js`, which puts the suit on 41 bones, three to a point: hands and feet are told where to be, fingers bend. Shoulders: the sleeve is not fused to the chest. Below the armpit both have a wall of their own (`armhole()` in man.py), lying against each other while the arm hangs. When an arm rises, a collarbone lifts the shoulder with it (`shoulder()` in suit.js) and the cloth gathers on top. After a new model the three preload names in `index.html` must be changed by hand.
- `js/desert.js`: dunes (`DUNES`), light, planet, sand under the boots, and the performance (`compose`, a GSAP timeline). `js/letters.js`: the headline as real text (`#says`), so it is sharp at every zoom; each letter follows the planet on its own spring.
- The layout is worked out in pixels of the page (`resize`), so text and picture fit at every size. On upright screens he stands right above the text.
- `textures/earth-*.webp` comes from `tools/earth.py`: coastlines written as coordinates.
- With reduced motion the finished picture stands still. Without WebGL or scripts `images/scene/first*.webp` stands in (`node tools/_still.mjs`, `python tools/_still.py`).

## Light and surfaces (v15)
- `js/bake.js`: worked out by the graphics chip while loading, nothing to download: the map of the sand, the weave of the cloth, and the whole desert with sky and clouds as the visor mirrors it (`AROUND`).
- The dunes are lit once, 3840 wide, and kept as a picture on the grid (`Sand.print`); each frame only adds shadow, footprints, wind and mist. Every dot works out the exact slope of the dunes (`DUNE`, the twin of `dune()`: change both). Change their look in `Sand.light`.
- `js/light.js`: the colour of the page (`PAPER`), and mist along the line of sight. On a white page light cannot be added, so the glow round the headline is a tint, made with CSS.
- Suit: painted sheet with seams and occlusion, relief sheet and weave turned into real slopes, matt cloth, gold visor (see v16), the logo printed straight into the cloth of both sleeves (no plate, no border: weave, folds and shade go through it), taken from the logo in the page.
- Arms: one chain from shoulder to glove. The hand swings round the shoulder in an arc, the elbow follows without ever flipping, the forearm takes half of the glove's turn, and near full stretch the arm gives way softly.
- Visor: a mirror like water. Dunes and clouds are mirrored from where they really are and slide past as the astronaut moves (`uSlide`), gloves, planet and chest too, and at the numbers and services the sheets that stand opposite (`opposite` in `js/mirror.js`). Only the broad light turns with the camera (`uFace`), so the shade of the gold stays the same.
- Scrolling: one scroll is one finished move (`stops`, `go`, `plan` in `js/site.js`). Desert, numbers and services are stops on every screen; on wide screens people, work, films, the planet, the quotes, the questions and the foot are stops too. One turn of the wheel, swipe or key goes to the next one. The films are stops on phones too. Inside "From idea to launch" every scroll, swipe or key walks to the next step (`stepTo`), and so do the names in the bar. Not with reduced motion: there the page scrolls plainly and the names show the steps.
- What counts as one scroll, `GESTURE` in `js/steer.js`: `START` (pixels before it counts), `QUIET` (pause that ends it), `ROLL` (a wheel rolled on counts again this often), `HOLD` (fingers that keep pushing), `AGAIN` (earliest second swipe), in milliseconds. The run-out of a trackpad swipe is never taken for a new one.
- How a move runs: `EASE.WALK` and `EASE.FILM` in `js/steer.js` (`Glide` keeps the speed when a move is sent further, and never passes the goal), `MOVE` in `js/site.js` (`FILM`, `STEP`: seconds; `FAR`: how much longer a longer way takes). The cards: `--pass` in `css/pages.css`.
- Camera: `views` in `js/desert.js` sets the three positions, `between` joins them. The canvas lies over the page and is transparent; invisible planes in the scene stand where the cards are, so the astronaut can be behind a card with the hands in front. The times are in the timeline `flight` in `js/site.js`, counted in screens of scrolling.
- Small graphics chips: the show runs at reduced sharpness, at rest it is drawn in full sharpness about 40 times a second. Strong ones draw up to 3840 wide. `?4k` forces that (for pictures; slow on small chips).
- In shaders only `textureLod` inside an `if`: other lookups make the driver run both sides, everywhere.

## Effects and levels (v16)
- Every effect has a switch and a strength in `js/fx.js`. http://localhost:5174/?dev opens a panel with all of them, the three levels, three tone curves and the frame rate (`js/dev.js`, this computer only). Rule: an effect that cannot be seen goes out. Tried and taken out: loose rope fibres, heat mirage strip, blur of the far dunes, specks in the air.
- Levels (`grade` in `js/desert.js`): high, medium, low. A small graphics chip starts low, a strong one high; `frame` in `js/main.js` goes down a level when pictures take longer than 21 ms for a while, and only then draws fewer pixels.
- Visor: `glass` in `js/suit.js` for the gold, `js/mirror.js` for what stands close (gloves, chest, planet, headline): six small pictures round the helmet, one or two renewed per frame on high, once on the others.
- `js/after.js`: ambient occlusion, a little grain. Uses the composer of pmndrs "postprocessing" 6.37.8, cut down to 12 KB (packed) by `tools/shake.py`; loaded on strong chips only.
- Tone curve: Khronos Neutral, applied once, inside the materials. ACES and AgX turned the sand grey.
- Dunes dissolve into the page towards the skyline (`melt` in `Sand`). No comments with // inside the one-line shaders: they switch off the rest of the line.

## Loading
Everything overlaps: `index.html` asks for the model, the Earth and (on touch screens) the small sheets at once; after a rebuild their names there must match `js/suit.js` and `js/desert.js`. `begin` in `js/desert.js` lets the graphics chip prepare its programs with a stand-in shape while the files come down; the shadow and finishing programs are prepared under the conditions they are drawn in, otherwise they are made twice. Pictures below the opening have low priority, the posters of the films come last.

## Still pictures
`index.html`, `css/site.css` and `js/site.js` are edited directly. The old generators `tools/_v13.py` and `_build12.py` would overwrite them and must not be run.

**Clarity.** The astronaut has to be as crisp as the founders: clean white cloth, deep folds, a firm outline against the white page (`cloth` in `js/suit.js`). Pictures are drawn with every pixel the screen has; only small graphics chips walk in with at least 80 % and turn to 100 % as soon as the astronaut stands (`js/main.js`).

## "From idea to launch": what to turn to tune it
The astronaut walks on the planet with the same jointed body as the opening (`js/globe.js`, `js/stride.js`, `js/gait.js`). **The page names the place, the body walks there.** The step under way (`st.step` in `js/site.js`) is handed over at once; heading and bar change with the page, the astronaut takes the time a person in a heavy suit needs (about 4 s for one step of the page). Ground, prints, things and camera follow his hips, never the scroll position. Scrolling faster never makes him run.
- **The walk**, `WALK` in `js/gait.js`: `CRUISE` and `FAST` (metres a second on a short and a long way, 1.42 and 1.64), `START` and `BRAKE` (m/s2), `CADENCE` (steps a second never passed, 2.33 = 140 a minute), `BOTH` (share of a step in which both boots carry him), `HALF` (half the width of his track), `TURN` (seconds for each of the three steps in which he turns round). `stepAt` is the length of a step at a speed (0.40 to 0.74 m), `pitch` how the boot rolls, `knee` how far the carrying knee bends, `carry` the upper body.
- **What must stay true.** A boot on the ground is a fixed point under its heel, later its toe; the ankle is worked out from that, never the other way round. The hips may not go faster than the legs can step (`legs` and `short` in `js/stride.js`): without that limit he falls behind on a slope, squats and drags a boot. Metres are measured on the hills themselves (`wayTo`, `stepsAt` in `js/globe.js`).
- **Very far at once**, `CUT` in `js/globe.js`: when more than `FROM` steps are left and the scrolling has been calm for `WAIT` seconds, the picture fades through white and he goes on in the same stride nearer to the goal. No running, no sliding.
- **To look inside** (this computer only): http://localhost:5174/?walk draws skeleton, joints, heel and toe, the anchors in the sand, slope and weight, and writes speed, step, beat, slip and depth (`js/walkdev.js`). Visitors never load it.
- Measured on 2027-01-02, 884 walks with random scrolling at 60 and 15 pictures a second: a loaded boot moves 0.3 cm at most, never both boots in the air, 5 mm into the sand at most. In about one walk in a hundred he bends one knee deeply for a moment when he starts again on the steepest slope.
- For the waiting body, in the same file: `BREATH` (in, out, pause), `SHIFT` (change of stance), `LOOK` (glances of the helmet), `GESTURE` (small gestures), and the arm clocks and amplitudes in `body()` (the numbers in `drift(...)`).
- **The wind**, `js/wind.js`: `WIND.BREEZE`, `PATCH` (how uneven the air is), `GUST` (strength), `FRONT` (how fast a gust crosses), `EVERY` and `LASTS` (seconds).
- `js/prints.js`: `PRINT.LIFE` (seconds for a print to fill to 1/e of its depth; about 2.3 times that is how long it stays plainly visible), `PRINT.WIND` (how fast edges are rounded). `BEHIND`, `AHEAD`, `BACK`: the stretch of the path that may carry prints, in metres from the hips; everything outside it is smooth.
- **Sand, particles and icons**, `SAND` in `js/globe.js`: `RIPPLE` and `FINE` (how fast the ridges and the small ripples between them travel, metres a second; 0 stands still), `RUSH` (how much faster in a gust), `VEIL` (the sand that runs over the ground, in the breeze and in a gust), `GRAINS`, `STREAKS`, `HAZE`, `NEAR` (how many), `PHONE` (the share of them on a touch screen), `GAP` (pixels kept free between an icon and the bar: desktop, tablet, phone).
- `js/globe.js`: `DUST` pool, `gain` and `tone` of each layer in `sow()`, the boot shadows in `boots()` (shader), the body shadow (`uL` direction, blur in `shade()`, opacity `.40`), how deep a flat boot sinks (`0.011`) and how he leans on slopes (`0.45`, `0.30`), dust per step in `puff()`.
- With `prefers-reduced-motion` nothing moves: he stands grounded, no grains, no dust. A device that keeps 26 ms or more per picture for about 150 pictures gets half the grains and a lighter pixel ratio (`slow` in `frame()`); the body is not simplified.
- **Speed.** Measured on a laptop with both chips, 1536 x 730 at 125 %: strong chip (RTX 4050) 7 ms a picture, weak chip (Intel UHD) 21 ms standing and 28 ms walking on a 144 Hz screen (a picture itself takes 14.4 ms). What makes that possible: the dunes are drawn for depth first, so each dot is painted once; chance in the sand comes from a small picture of dice (`dice`) instead of sines; the light is turned into the frame of the planet once a picture; the sand of the footprints moves 60 times a second at most; the body shadow is renewed every second picture on a weak chip (`small`).
- Programs for the graphics chip are made for what they draw into. Prepare them with `ahead()` from `js/bake.js` (its last argument: a picture, not the screen), or they are made twice and the page stands still meanwhile.
- Testing in a hidden (headless) Chrome on the weak chip: after 2.5 s without 3D the next 3D call waits 2 s, for any page. A visible browser does not do that.
