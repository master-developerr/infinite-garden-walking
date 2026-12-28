# Media Hues: one system

**Idea.** Everything grows out of the dot of the logo. It hops while the page loads, counts the years, brands and events, prints the ground behind the people, holds the brand logos and fills the buttons. One warm hue from top to bottom: coral leads, its neighbour apricot supports it, blue ink only writes. The meadow belongs to the opening alone.

**Wordmark.** "mediahues", one line of even weight, drawn from circles and straight stems (`tools/mark.py`). Ink letters, coral dot. While the page loads the dot hops as slowly as he walks; then it floods the screen and draws back into its place, and the name becomes the header.

**Opening.** At rest only the name and the walker. One small scroll plays the rest by itself in about 1.2 seconds, faster when the page is scrolled faster: the name shrinks straight up along the middle, a small glass pill forms round it, the pill opens to both sides into the header, and the letters of "Your brand in full colour" rise into the place the name has left and take their colour. Two short notes stand on both sides of him. No scroll is held back; at the top it runs back.

**Numbers.** 10, 28 and 300 dots, all of one size and one spacing, so the areas can be compared: ink, apricot, coral. Each field pours out of one dot while the figure counts along. The dots breathe slowly and swell under the pointer.

**Colour.** Primary, 80 parts: coral `#f36c4c` (`#cf4022` for text on white). Secondary, 15 parts, next to it on the wheel: apricot `#fbb97c`, and its pale tint `#fee7d3` for grounds. Opposite, 5 parts: ink `#14213a`, for text, small buttons and the last piece of a strip, never as a ground of a section. White between them, `#5e6370` grey text, `#ebe1da` hairlines. Every section carries all three, so no part of the page looks like another brand.

**Type.** Red Hat Display for everything that is read: headings 600, leading sentences 550, reading 400. Mona Sans Expanded Black only where the page becomes a comic: the title and names of the people, the quote marks, the error page. Sizes: `--head` for section headings, `--mid` for leading sentences and names, 1.0625rem for reading.

**Layout.** One outer margin (`--edge`), a narrow column that names and a wide one that shows, hairlines between rows, corners of 3px. No cards, no shadows except under the header and pop-ups.

**Pictures.** One standard for every photograph: 3:2, corners of 3px, the same width within a group, and the same strip along the foot, 6px high, 80 / 15 / 5. The five service photographs are brought to one light and one strength of colour. Small and factual, never across the page. The client's own work keeps its colours.

**Selected work.** Three pictures on one line, each with a strip of four small ones. Moving across a picture leafs through them; the strip shows which one is on.

**Films.** The only full-screen pictures, in three depths: the window moves with the page, the film far behind it at a quarter of that pace while it comes slowly nearer, the title a little ahead. No other transition here. Upright screens get upright films, cut around the subject.

**People.** A page of a comic. A huge heavy title on a print screen of coral dots; in front of it the three founders drawn in ink (`tools/ink.py` makes the drawings from the photographs: outline, black, print dots, faces unchanged), cut by the edge of the screen, each with a caption box. On scrolling the dots grow into one another until coral has the ground, the title turns to ink, the three step forward and dissolve, and the sentence appears. No rays or bursts behind them.

**Words.** Each client has a whole page, pale and then apricot; the second slides over the first.

**Brands.** Big dots on two rows that roll against each other and pick up the pace of the page.

**Edges.** Where a coloured section meets white, the colour runs out in print dots: above and below the people, above the footer. Nowhere else.

**Motion.** GSAP with ScrollTrigger and SplitText. Every arrival follows the pace of the scroll: scroll fast and it finishes fast, so nothing is missed (`tell` in `js/site.js`). Buttons fill with a dot from where the pointer came in and give a little when pressed. The walk starts quick and settles into its slow pace. Clients' sentences light up word by word. The planet follows the scrollbar directly. With reduced motion everything stands still and all content is visible.

**Glass.** Only the header, which appears as the wordmark arrives in it.

**Writing.** Plain and short, sentence case: "10+ years in business". One line for a service. No labels above headings, no figures we cannot support.

## Phones: no empty band
The screen of a phone grows when the browser's bars slide away. Every pinned screen (opening, people, planet) is `100lvh` tall, and what stands at its foot is lifted by `--bars`, the part still hidden. The opening keeps its framing (`fit` in `js/main.js`) and shows more meadow below. On phones nothing is stretched to a screen height: the client pages are as tall as their words, and the films follow the work at once. Test both states: `SV=.83 node tools/_site.mjs w412x862 …` (bars away) and `SV=.83 DV=.83 LV=1.206 … w412x715` (bars shown).

Robin's ink picture has its own treatment in `tools/ink.py` (`robin`), because the photograph is burnt out: solid hair, clean lenses, shade on the face.

## Films and glass (last set)
Films: the film runs against the page (22vh either way) and pulls back from 1.6 to 1.16 as its window fills the screen; titles fly ahead by 42vh, the line beside them by 74vh on wide screens. The zoom must always cover the shift (test: `reference/_i20.js`).
Header: clear liquid glass on every size. In Chromium a lens bends and splits the light at the rim and frosts only the middle, so the words stay readable; Safari and Firefox get blur, rim light and shine. The light on the rim (`--sun`) wanders with the scroll. The phone menu is a sheet of the same glass.
