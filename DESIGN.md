# Media Hues: one system

**Idea.** One warm hue from top to bottom. Coral, the dot of the logo, leads every section; its neighbour apricot supports it; blue ink, from the other side of the colour wheel, only writes. Everything around them is white and still. The meadow belongs to the opening alone.

**Wordmark.** "mediahues", one line of even weight, drawn from circles and straight stems (`tools/mark.py`). Ink letters, coral dot. While the page loads the dot hops as slowly as he walks; then it floods the screen and draws back into its place, and the name becomes the header.

**Opening.** At rest only the name and the walker. One small scroll plays the rest by itself in about 1.4 seconds: the name leaves for the header and "We plan it, we film it, you get seen" pops up word by word on both sides of him, the last word in coral. The scene rests for half a screen, then the page goes on. No scroll is ever held back; at the top it runs back.

**Colour.** Primary, 80 parts: coral `#f36c4c` (`#cf4022` for text on white). Secondary, 15 parts, next to it on the wheel: apricot `#fbb97c`, and its pale tint `#fee7d3` for grounds. Opposite, 5 parts: ink `#14213a`, for text, small buttons and the last piece of a strip, never as a ground of a section. White between them, `#5e6370` grey text, `#ebe1da` hairlines. Every section carries all three, so no part of the page looks like another brand.

**Type.** Red Hat Display only. Headings 600, leading sentences 550, reading 400. Nothing heavier, nothing thin. Sizes: `--head` for section headings, `--mid` for leading sentences and names, 1.0625rem for reading.

**Layout.** One outer margin (`--edge`), a narrow column that names and a wide one that shows, hairlines between rows, corners of 3px. No cards, no shadows except under the header and pop-ups.

**Pictures.** One standard for every photograph: 3:2, corners of 3px, the same width within a group, and the same strip along the foot, 6px high, 80 / 15 / 5. The five service photographs are brought to one light and one strength of colour. Small and factual, never across the page. The client's own work keeps its colours.

**Selected work.** The page rests here for almost half a screen, so nobody scrolls past. The three pictures open together, before the section arrives, on one line.

**Films.** The only full-screen pictures, in three depths: the window moves with the page, the film far behind it at a quarter of that pace while it comes slowly nearer, the title a little ahead. No other transition here. Upright screens get upright films, cut around the subject.

**People.** An apricot ground, the title huge in coral, the three founders in black and white in front of it, drifting slowly at different depths, each name under its person. On scrolling, coral takes the ground, the title turns to ink, they dissolve into it, and the sentence appears under the title.

**Motion.** GSAP with ScrollTrigger and SplitText. Colour goes first, the picture follows. One ease. The walk starts quick and settles into its slow pace. Clients' sentences light up word by word as they are read. The planet follows the scrollbar directly, never on its own time. With reduced motion everything stands still and all content is visible.

**Glass.** Only the header, which appears as the wordmark arrives in it.

**Words.** Plain and short, sentence case: "10+ years in business". One line for a service. No labels above headings, no figures we cannot support.
