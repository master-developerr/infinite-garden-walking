# Media Hues: one system

**Idea.** "Colouring your growth": the hues of the logo pull colour into the page. An astronaut brings the headline down from the sky on a rope; its colour runs out from the Earth, the o of growth. Below, one warm hue from top to bottom: coral leads, its neighbour apricot supports it, blue ink only writes. Dots count the years, brands and events, print the ground behind the people, hold the brand logos and fill the buttons. The rainbow belongs to the headline alone, the desert to the opening.

**Logo.** MEDIA thin, HUES bold, the E as three bars: red `#d2482f`, violet `#8b3d9f`, blue `#1f38d3` (`tools/logo.py` draws `images/logo.svg`, `logo-white.svg`, `icon.svg`). While the page loads the bars fill up; then the name glides into the header. Over dark films the bars are lighter, over coral they are ink. The three bars alone are the small sign: browser tab, arm badges.

**Opening.** One pinned stage (`#home`) with three screens and one astronaut, a single camera shot. First the desert: the astronaut walks in, a rope falls, three heaves bring the headline down, colour spreads, and the text with "Send a brief" appears. That takes about five seconds and runs faster when somebody scrolls. Then scrolling moves the camera: the astronaut lets go of the rope, words and sand leave, and the camera comes close. No water, no flowers, no cut. `js/walk.js` ties the page to the picture.

**Numbers.** The camera ends beside the astronaut, large on the left, the name on the arm badge. Title and three columns between hairlines on the right: 10, 300 and 28 dots, all of one size: ink, coral, apricot. On upright screens the title stands beside the helmet and the figures below.

**Full-service agency.** Scrolling on, the camera goes round to the front and the five services come up as cards in one line. The astronaut stands behind the last one, a hand on the fourth card and one on the fifth. On phones the cards are rows of one sheet and the astronaut leans on its top edge.

**Colour.** Primary, 80 parts: coral `#f36c4c` (`#cf4022` for text on white). Secondary, 15 parts, next to it on the wheel: apricot `#fbb97c`, and its pale tint `#fee7d3` for grounds. Opposite, 5 parts: ink `#14213a`, for text, small buttons and the last piece of a strip, never as a ground of a section. White between them, `#5e6370` grey text, `#ebe1da` hairlines. Every section carries all three, so no part of the page looks like another brand.

**Type.** Red Hat Display for everything that is read: headings 600, leading sentences 550, reading 400. Mona Sans Expanded Black only where the page becomes a comic: the title and names of the people, the quote marks, the error page. Sizes: `--head` for section headings, `--mid` for leading sentences and names, 1.0625rem for reading.

**Layout.** One outer margin (`--edge`), a narrow column that names and a wide one that shows, hairlines between rows, corners of 3px. Cards only where the astronaut holds them (services) or where something is taken in the hand (client card, questions): white, `--card` corners, one soft blue shadow.

**Pictures.** One standard for every photograph: 3:2, corners of 3px, the same width within a group, and the same strip along the foot, 6px high, 80 / 15 / 5. The five service photographs are brought to one light and one strength of colour. Small and factual, never across the page. The client's own work keeps its colours.

**Selected work.** Three pictures on one line, each with a strip of four small ones. Moving across a picture leafs through them; the strip shows which one is on.

**Films.** The only full-screen pictures, in three depths: the window moves with the page, the film far behind it at a quarter of that pace while it comes slowly nearer, the title a little ahead. No other transition here. Upright screens get upright films, cut around the subject.

**People.** A page of a comic. A huge heavy title on a print screen of coral dots; in front of it the three founders drawn in ink (`tools/ink.py` makes the drawings from the photographs: outline, black, print dots, faces unchanged), cut by the edge of the screen, each with a caption box. On scrolling the dots grow into one another until coral has the ground, the title turns to ink, the three step forward and dissolve, and the sentence appears. No rays or bursts behind them.

**Words.** A band in apricot with one client and a helmet in a round cut; below it the title, and the other client on a white card with a laptop. Quotes are the clients' own words, unchanged, and light up word by word. Round, curly quote mark in coral (`--quote`).

**Brands.** Big dots on two rows that roll against each other and pick up the pace of the page.

**Edges.** Where a coloured section meets white, the colour runs out in print dots: above and below the people, above the footer. Nowhere else.

**Motion.** GSAP with ScrollTrigger and SplitText. Every arrival follows the pace of the scroll: scroll fast and it finishes fast, so nothing is missed (`tell` in `js/site.js`). Buttons fill with a dot from where the pointer came in and give a little when pressed. Clients' sentences light up word by word. The planet follows the scrollbar directly. With reduced motion everything stands still and all content is visible.

**Glass.** Only the header, which appears as the wordmark arrives in it.

**Writing.** Plain and short, sentence case. Every line says something that can be checked: who does it, what you get, when. One main action everywhere, "Send a brief", with the promise beside it: a strategist replies within one working day. No labels above headings but the one "FAQ", no figures we cannot support, client quotes unchanged, no long dashes. The headline is pictures of letters in the scene and a real `h1` in the page.

## Phones: no empty band
The screen of a phone grows when the browser's bars slide away. Every pinned screen (opening, people, planet) is `100lvh` tall, and what stands at its foot is lifted by `--bars`, the part still hidden. The opening keeps its framing (`hs` in `js/main.js`) and shows more sand below. On phones nothing is stretched to a screen height: the client pages are as tall as their words, and the films follow the work at once. Test both states: `SV=.83 node tools/_site.mjs w412x862 …` (bars away) and `SV=.83 DV=.83 LV=1.206 … w412x715` (bars shown).

Robin's ink picture has its own treatment in `tools/ink.py` (`robin`), because the photograph is burnt out: solid hair, clean lenses, shade on the face.

## Films and glass (last set)
Films: the film runs against the page (22vh either way) and pulls back from 1.6 to 1.16 as its window fills the screen; titles fly ahead by 42vh, the line beside them by 74vh on wide screens. The zoom must always cover the shift (test: `reference/_i20.js`).
Header: clear liquid glass on every size. In Chromium a lens bends and splits the light at the rim and frosts only the middle, so the words stay readable; Safari and Firefox get blur, rim light and shine. The light on the rim (`--sun`) wanders with the scroll. The phone menu is a sheet of the same glass.

## The desert (v14)
All of it is code; no film, no bought model.
- The astronaut is made with numpy alone, in five steps: `python tools/man.py 1.3` (sculpt), `python tools/skin.py 3072` (unfold), `python tools/pack15.py -m` (model), `python tools/paint.py` (colour and folds, a minute or two), `python tools/pack15.py -t` (sheets). `tools/side.webp` is the side photograph it was measured and painted from. pack15 gives the files new names and writes them into `js/suit.js`, which puts the suit on 21 bones: hands and feet are told where to be, fingers bend.
- `js/desert.js`: dunes (`DUNES`), light, planet, sand under the boots, and the performance (`compose`, a GSAP timeline). `js/rope.js`: a rope of 72 points that fall, swing and pull straight. `js/letters.js`: the headline cut from Red Hat Display; each letter follows the planet on its own spring.
- The layout is worked out in pixels of the page (`resize`), so text and picture fit at every size. On upright screens he stands right above the text.
- `textures/earth.webp` comes from `tools/earth.py`: coastlines written as coordinates.
- With reduced motion the finished picture stands still. Without WebGL or scripts `images/scene/first*.webp` stands in (`node tools/_still.mjs`, `python tools/_still.py`).

## Light and surfaces (v15)
- `js/bake.js`: noise turned into the normal, height and occlusion map of the sand by the graphics chip while loading. Nothing to download.
- The dunes are lit once, 3840 wide, and kept as a picture on the grid (`Sand.print`); each frame only adds shadow, footprints, wind and mist. Change their look in `Sand.light`.
- `js/light.js`: the colour of the page (`PAPER`), mist along the line of sight and the glow. On a white page light cannot be added, so the glow tints instead.
- Suit: painted sheet with folds, seams and occlusion, matt cloth, gold visor that mirrors sky and dunes, the logo drawn onto both arms from the logo in the page.
- Camera: `views` in `js/desert.js` sets the three positions, `between` joins them. The canvas lies over the page and is transparent; invisible planes in the scene stand where the cards are, so the astronaut can be behind a card with the hands in front. The times are in the timeline `flight` in `js/site.js`, counted in screens of scrolling.
- Small graphics chips: the show runs at reduced sharpness, at rest it is drawn in full sharpness about 40 times a second. Strong ones draw up to 3840 wide. `?4k` forces that (for pictures; slow on small chips).
- In shaders only `textureLod` inside an `if`: other lookups make the driver run both sides, everywhere.

## Still pictures
`node tools/_still.mjs`, then `python tools/_still.py`, draw the pictures for devices without 3D from the scene itself: `images/scene/first*.webp`, `numbers.webp` and `images/share.jpg`.

Questions: photograph card (radius up to 42px) on the left, stays while the questions scroll; each question its own card, the open one on `--pale`.

`index.html`, `css/site.css` and `js/site.js` are edited directly. The old generators `tools/_v13.py` and `_build12.py` would overwrite them and must not be run.
