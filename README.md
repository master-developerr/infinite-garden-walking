# Media Hues – website

The site of Media Hues, a Dubai marketing agency with a production studio inside. It opens on an astronaut who walks for ever
through a meadow of magenta and gold blossom, drawn live in the browser with three.js. Plain HTML, CSS and JavaScript, no build step.

## Open it

Any small web server works, for example from this folder:

    python -m http.server 5174 --bind 127.0.0.1

Then open http://localhost:5174. Opening `index.html` by double-click does not work: browsers block modules and models from files.

- Scrolling: the scene drifts a little slower than the page. Pointer, or tilting a phone: slight parallax.
- `?quality=high` or `?quality=low` overrides the automatic choice. Integrated and phone graphics start on low.
- With "reduce motion" switched on, the scene is one still picture.

## The page, from top to bottom

Loading: the dot of the i hops, floods the screen and draws back · name and walker, one scroll turns the name into the header and raises the opening line · three numbers counted in dots · services, five rows with small pictures ·
the people as a comic page, until the print dots grow into plain coral and they dissolve into it · work ·
three full-screen films in parallax, each drifting far behind its moving window · from idea to launch, round a small green planet · in their words · brands · questions · a low footer.

The look follows one system, written down in `DESIGN.md`: white, one typeface and three colours, 80 parts coral, 15 apricot, 5 blue ink.

- All words are in `index.html`, `privacy.html` and `terms.html`. Look and sizes: `css/site.css`. Header glass, scroll stories, films and pop-ups: `js/site.js`.
- **Own films:** replace `media/<name>-1920.mp4` (large screens), `-960.mp4` (small ones), `-tall.mp4` (upright phones, 760 x 1080) and the stills `<name>.webp` and `<name>-tall.webp`. The ones here are from Mixkit under its Stock Video Free License (items 50639, 4188 and 52427), which allows commercial use.
- **The brief** opens the visitor's own mail program, addressed to hello@mediahues.com. To send it straight from the page, post the form to a form service in the `submit` handler of `js/site.js`.
- **The planet** (`js/globe.js`) is a real three-dimensional ball: it follows the scrollbar directly; `SIXTH` is the turn for one step, `CYCLES` the walk cycles he makes meanwhile, `MAKE` builds the six objects. `images/walk.webp` holds 48 pictures of one walk cycle, taken from the model of the opening scene.
- **The wordmark** is our own lettering, drawn by `tools/mark.py` and pasted as a small drawing into the three pages. The dot of the i carries the hue.
- **Numbers:** change the text and both `data-n` in `index.html`; `js/dots.js` draws as many dots.
- **The people:** `tools/ink.py` draws `images/team/<name>-ink.webp` from a cut-out photograph in `reference/_team/`.
- **Search and sharing:** `robots.txt`, `sitemap.xml`, `llms.txt`, the page head and `images/share.jpg`. All carry the address of the live site: when the domain changes, replace `infinite-garden-walking.vercel.app` in these files and in the three pages.
- **Security:** `vercel.json` sends a strict content policy. The two scripts written into `index.html` are allowed by their fingerprint: after changing one of them, its `sha256-` value there must be renewed, or the browser will refuse it (its console prints the new value).
- **The quick start of the walk:** `walk.rate` in `js/site.js` (4.6 times the normal pace, easing to 1 over 6.5 seconds). The gravity of the walk itself does not change.
- Scroll animation: GSAP 3.15 with ScrollTrigger and SplitText, served from `vendor/gsap/`.
- Fonts: Red Hat Display and Mona Sans, SIL Open Font License, served from `fonts/`.

## Loading and speed

The page shows its loading screen until the scene is ready to walk, at most 9 seconds; after that, or where the scene cannot run,
`textures/first-7.webp`, the opening frame, stands in
(about 4 MB in all; strong graphics cards fetch 1 MB of finer gear afterwards). Drawing stops while the scene is out of
sight, and the resolution steps down by itself if a device cannot keep up. `vercel.json` lets browsers keep models, textures, fonts
and three.js for a year, so a changed texture or three.js version needs a new file name. Models get one by themselves.

## What is where

| File | What it does |
| --- | --- |
| `js/dots.js` | the dots of the numbers and the print screen behind the people |
| `js/main.js` | loading, camera, parallax, automatic resolution |
| `js/walk.js` | the two numbers shared by the page and the scene: how much is loaded, how fast he walks |
| `js/common.js` | sun, white studio light, soft shadows, light shining through leaves, light patterns off water, ground; the wind: gusts carried across the field, every spot a damped spring |
| `js/suit.js` | simulated cloth and gear, colours of the suit; `STEP` at the top is the time one step takes, in seconds |
| `js/meadow.js` | soil, grass, the ponds with their mirror picture and ripples |
| `js/flowers.js` | the flowers: low sprays of small blossoms, magenta, pink, coral and gold, growing in patches |
| `js/tread.js` | footsteps: every boot folds the plants it lands on and shoulders those around it aside; they rise again slowly; `WEIGHT` is how hard he presses, 1 = on earth |
| `js/unpack.js` | rebuilds the packed models in a background thread |
| `js/post.js` | haze and light shafts, glow, steady picture (each frame laid over the ones before it), final colour |

## Gravity

He walks at half of earth's gravity. `GRAVITY` at the top of `tools/body.py` (1 = earth) sets the hang of the cloth, the rise
and fall of the body, the stride and the arms; rebuild the models afterwards with `cloth.py`, `pack.py`, `thin.mjs` and
`squeeze.py` (about a minute and a half). Set `WEIGHT` in `js/tread.js` to match.

## Rebuild the models (only after changing a shape)

Python with numpy and Pillow, and Node. From `tools/`:

    python cloth.py 1.25 ../models/cloth.npz 6     # the loose suit, simulated through one walk cycle
    python gear.py 1.0 ../models/gear.npz          # helmet, pack, gloves, boots
    python gear.py 2.8 ../models/gear_light.npz    # a coarse copy, used to work out shade
    python pack.py                                 # -> models/raw/suit.bin, suit.json
    node thin.mjs                                  # the gear for small graphics chips
    python squeeze.py                              # -> models/*-<fingerprint>.bin, js/files.js, links in index.html
    python flora.py                                # the petals: textures/flora-5.webp (half a minute; only after changing a flower)
