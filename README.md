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

Name and walker · numbers · services, each with its picture · the people (black and white, then orange takes the screen) · work ·
three film windows · from idea to launch, round a small planet · in their words · brands · questions · send a brief · footer.

The look follows one system, written down in `DESIGN.md`: white, ink, the orange of his suit, one typeface.

- All words are in `index.html`, `privacy.html` and `terms.html`. Look and sizes: `css/site.css`. Header glass, scroll stories, rolling numbers, films and pop-ups: `js/site.js`.
- **Own films:** replace `media/<name>-1920.mp4`, `media/<name>-960.mp4` and the still `media/<name>.webp`. The ones here are from Mixkit under its Stock Video Free License (items 50639, 4188 and 52427), which allows commercial use.
- **The brief** opens the visitor's own mail program, addressed to hello@mediahues.com. To send it straight from the page, post the form to a form service in the `submit` handler of `js/site.js`.
- **The planet** (`js/globe.js`) is a real three-dimensional ball: `SIXTH` is the turn for one step, `CYCLES` the walk cycles he makes meanwhile, `MAKE` builds the six objects. `images/walk.webp` holds 48 pictures of one walk cycle, taken from the model of the opening scene.
- Font: Mona Sans, SIL Open Font License, served from `fonts/`.

## Loading and speed

The page shows `textures/first-7.webp`, the opening frame, at once, and fades to the live scene when the model is there
(about 4 MB in all; strong graphics cards fetch 1 MB of finer gear afterwards). Drawing stops while the scene is out of
sight, and the resolution steps down by itself if a device cannot keep up. `vercel.json` lets browsers keep models, textures, fonts
and three.js for a year, so a changed texture or three.js version needs a new file name. Models get one by themselves.

## What is where

| File | What it does |
| --- | --- |
| `js/main.js` | loading, camera, parallax, automatic resolution |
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
