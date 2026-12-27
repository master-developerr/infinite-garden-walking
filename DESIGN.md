# Media Hues: one system

**Idea.** Hues, in proportion. Three colours taken from the logo, always 80 / 15 / 5; everything around them is white and still. The meadow belongs to the opening alone.

**Wordmark.** "mediahues", one line of even weight, drawn from circles and straight stems (`tools/mark.py`). Navy letters, coral dot. It fills with ink while the page loads, stands over the opening, and becomes the header.

**Colour.** Primary, 80 parts: navy `#15173a`, the letters of the logo (text, dark grounds, bands; `#2a2e66` is its lighter step). Secondary, 15 parts: coral `#ee7466`, the dot of the logo (what matters most: the people title, the takeover, the button in the footer; `#d9462f` is coral for text on white). Tertiary, 5 parts: peach `#f8c69a` (names on navy, the last piece of every strip). White is the ground, `#5d6079` grey text, `#dfe0ea` hairlines. The proportion itself is drawn wherever colour appears: loading curtain, bands of the numbers, the strip under every photograph, the footer. No other hue in the interface.

**Type.** Red Hat Display only. Headings 600, leading sentences 550, reading 400. Nothing heavier, nothing thin. Sizes: `--head` for section headings, `--mid` for leading sentences and names, 1.0625rem for reading.

**Layout.** One outer margin (`--edge`), a narrow column that names and a wide one that shows, hairlines between rows, corners of 3px. No cards, no shadows except under the header and pop-ups.

**Pictures.** One standard for every photograph: 3:2, corners of 3px, the same width within a group, and the same strip along the foot, 6px high, 80 / 15 / 5. The five service photographs are brought to one light and one strength of colour. Small and factual, never across the page. The client's own work keeps its colours.

**Films.** The only full-screen pictures, in three depths: the window moves with the page, the film far behind it at a quarter of that pace while it comes slowly nearer, the title a little ahead. No other transition here. Upright screens get upright films, cut around the subject.

**People.** A navy ground with a deep glow, the title huge in coral, the three founders in black and white in front of it, drifting slowly at different depths, each name under its person. On scrolling, the title turns to ink, coral takes the ground, they dissolve into it, and the sentence appears under the title.

**Motion.** GSAP with ScrollTrigger and SplitText. Colour goes first, the picture follows. One ease. The walk starts quick and settles into its slow pace. Clients' sentences light up word by word as they are read. The planet follows the scrollbar directly, never on its own time. With reduced motion everything stands still and all content is visible.

**Glass.** Only the header, which appears as the wordmark arrives in it.

**Words.** Plain and factual, sentence case. No labels above headings, no figures we cannot support.
