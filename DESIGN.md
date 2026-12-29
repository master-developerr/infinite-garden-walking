# Media Hues: one system

**Idea.** Everything grows out of the dot of the logo. It hops while the page loads, counts the years, brands and events, prints the ground behind the people, holds the brand logos and fills the buttons. One warm hue from top to bottom: coral leads, its neighbour apricot supports it, blue ink only writes. The meadow belongs to the opening alone.

**Wordmark.** "mediahues", one line of even weight, drawn from circles and straight stems (`tools/mark.py`). Ink letters, coral dot. While the page loads the dot hops as slowly as he walks; then it floods the screen and draws back into its place, and the name becomes the header.

**Opening.** One pinned stage (`#home`, 185svh of scrolling) with three moments. At rest only the name over a film of an astronaut walking through wild flowers. One small scroll turns the name into the header and brings "Your brand in full colour" on the left (400 weight, "full colour" in `--warm`), with a thin line from the astronaut to the note. Then the camera flies through blossoms out of focus; for a moment one fills the lens with coral and apricot, and behind it the picture has changed to the numbers. `walk.open` and `walk.fly` (js/walk.js) tie the page to the picture.

**Numbers.** The astronaut stands large on the left, the name on the arm badge; title and three white cards on the right (radius `--card`). 10, 28 and 300 dots, all of one size: ink, apricot, coral. The cards rise, then the dots pour out of one while the figure counts. On upright screens the title stands beside the helmet and the cards below.

**Colour.** Primary, 80 parts: coral `#f36c4c` (`#cf4022` for text on white). Secondary, 15 parts, next to it on the wheel: apricot `#fbb97c`, and its pale tint `#fee7d3` for grounds. Opposite, 5 parts: ink `#14213a`, for text, small buttons and the last piece of a strip, never as a ground of a section. White between them, `#5e6370` grey text, `#ebe1da` hairlines. Every section carries all three, so no part of the page looks like another brand.

**Type.** Red Hat Display for everything that is read: headings 600, leading sentences 550, reading 400. Mona Sans Expanded Black only where the page becomes a comic: the title and names of the people, the quote marks, the error page. Sizes: `--head` for section headings, `--mid` for leading sentences and names, 1.0625rem for reading.

**Layout.** One outer margin (`--edge`), a narrow column that names and a wide one that shows, hairlines between rows, corners of 3px. Cards only where the photograph is behind them (numbers) or where something is taken in the hand (client card, questions): white, `--card` corners, one soft blue shadow.

**Pictures.** One standard for every photograph: 3:2, corners of 3px, the same width within a group, and the same strip along the foot, 6px high, 80 / 15 / 5. The five service photographs are brought to one light and one strength of colour. Small and factual, never across the page. The client's own work keeps its colours.

**Selected work.** Three pictures on one line, each with a strip of four small ones. Moving across a picture leafs through them; the strip shows which one is on.

**Films.** The only full-screen pictures, in three depths: the window moves with the page, the film far behind it at a quarter of that pace while it comes slowly nearer, the title a little ahead. No other transition here. Upright screens get upright films, cut around the subject.

**People.** A page of a comic. A huge heavy title on a print screen of coral dots; in front of it the three founders drawn in ink (`tools/ink.py` makes the drawings from the photographs: outline, black, print dots, faces unchanged), cut by the edge of the screen, each with a caption box. On scrolling the dots grow into one another until coral has the ground, the title turns to ink, the three step forward and dissolve, and the sentence appears. No rays or bursts behind them.

**Words.** A band in apricot with one client and a helmet in a round cut; below it the title, and the other client on a white card with a laptop. Quotes are the clients' own words, unchanged, and light up word by word. Round, curly quote mark in coral (`--quote`).

**Brands.** Big dots on two rows that roll against each other and pick up the pace of the page.

**Edges.** Where a coloured section meets white, the colour runs out in print dots: above and below the people, above the footer. Nowhere else.

**Motion.** GSAP with ScrollTrigger and SplitText. Every arrival follows the pace of the scroll: scroll fast and it finishes fast, so nothing is missed (`tell` in `js/site.js`). Buttons fill with a dot from where the pointer came in and give a little when pressed. The walk starts quick and settles into its slow pace. Clients' sentences light up word by word. The planet follows the scrollbar directly. With reduced motion everything stands still and all content is visible.

**Glass.** Only the header, which appears as the wordmark arrives in it.

**Writing.** Plain and short, sentence case: "10+ years in business". One line for a service. No labels above headings but the one "FAQ", no figures we cannot support.

## Phones: no empty band
The screen of a phone grows when the browser's bars slide away. Every pinned screen (opening, people, planet) is `100lvh` tall, and what stands at its foot is lifted by `--bars`, the part still hidden. The opening keeps its framing (`fit` in `js/main.js`) and shows more meadow below. On phones nothing is stretched to a screen height: the client pages are as tall as their words, and the films follow the work at once. Test both states: `SV=.83 node tools/_site.mjs w412x862 …` (bars away) and `SV=.83 DV=.83 LV=1.206 … w412x715` (bars shown).

Robin's ink picture has its own treatment in `tools/ink.py` (`robin`), because the photograph is burnt out: solid hair, clean lenses, shade on the face.

## Films and glass (last set)
Films: the film runs against the page (22vh either way) and pulls back from 1.6 to 1.16 as its window fills the screen; titles fly ahead by 42vh, the line beside them by 74vh on wide screens. The zoom must always cover the shift (test: `reference/_i20.js`).
Header: clear liquid glass on every size. In Chromium a lens bends and splits the light at the rim and frosts only the middle, so the words stay readable; Safari and Firefox get blur, rim light and shine. The light on the rim (`--sun`) wanders with the scroll. The phone menu is a sheet of the same glass.

## The photographs of the opening (v13)
`js/main.js` puts photographs on planes in three.js: sky (drawn), film of the walk with its own cut-out below the picture (`media/walk.mp4`, upright `walk-tall.mp4`), hillside (`land`), astronaut (`astronaut`), blossoms (`blossom`), all in `images/scene/`. The sky of the film is evened out to grey and multiplied into ours. Near things follow the pointer further than far ones. The film pauses once the numbers are there.
Sources: the owner's own clip and pictures; the astronaut from the side, the helmet and the laptop were made with an image generator, the name added by hand afterwards. Made by `tools/_walk13.py`, `_matte13.py`, `_still13.py`, `_land13.py`; still versions and the share picture by `tools/_still.mjs`. With reduced motion, without scripts or without WebGL the same two pictures stand still, the second built in CSS (`.there`).
Questions: photograph card (radius up to 42px) on the left, stays while the questions scroll; each question its own card, the open one on `--pale`.
