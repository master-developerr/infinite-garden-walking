# Media Hues – ring meadow

A landing intro drawn live in the browser with three.js. An astronaut in a loose suit walks for ever through a flower
meadow under a planet's ring. One scroll wakes the ring, light beams break out, the camera flies past his shoulder
into the light, and the page ends fully white, ready for the site.

## Open it

Any small web server works, for example from this folder:

    python -m http.server 5174 --bind 127.0.0.1

Then open http://localhost:5174. Opening `index.html` by double-click does not work: browsers block modules and models from files.

- Scroll down, swipe up, press Down / Page Down / Space, or click the cue: play the flight (5.6 s). The opposite gesture plays it back.
- Pointer, or tilting a phone: parallax.
- `?quality=high` or `?quality=low` overrides the automatic choice. Integrated and phone graphics start on low.

## Hand-over to the site

When the page is fully white, `<html data-intro="complete">` is set and the window fires `mediahues:intro-complete`.
Other states: `ready`, `opening`, `closing`.

    addEventListener('mediahues:intro-complete', () => { /* show the site */ });

## Loading

The page shows `textures/first-3.webp`, the opening frame, at once, and fades to the live scene when the models are there
(about 5.5 MB in all; strong graphics cards fetch 1 MB of finer gear afterwards). `vercel.json` lets browsers keep models,
textures and three.js for a year, so a changed texture or three.js version needs a new file name. Models get one by themselves.

## What is where

| File | What it does |
| --- | --- |
| `js/main.js` | timeline, camera, input, automatic resolution |
| `js/common.js` | sun, sky light, soft shadows, rim light, ground, caustics; the wind: gusts carried across the field, every spot a damped spring |
| `js/sky.js` | sky, moving ring, ships |
| `js/land.js` | mountains and valley |
| `js/suit.js` | simulated cloth, gear, bouquet |
| `js/meadow.js` | grass, flowers, shrubs, mirror pool |
| `js/unpack.js` | rebuilds the packed models in a background thread |
| `js/tread.js` | footsteps: every boot folds the grass it lands on and shoulders the plants around it aside; they rise again slowly |
| `js/post.js` | steady picture (each frame laid over the ones before it), volumetric fog and light beams, depth of field, bloom, grading |

## Rebuild the models (only after changing a shape)

Python with numpy and Pillow, and Node. From `tools/`:

    python cloth.py 1.25 ../models/cloth.npz 6     # the loose suit, simulated through one walk cycle
    python gear.py 1.0 ../models/gear.npz          # helmet, pack, straps, gloves, boots
    python gear.py 2.8 ../models/gear_light.npz    # the same for small graphics chips
    python pack.py                                 # -> models/raw/suit.bin, suit.json
    node land.mjs                                  # -> models/raw/land.bin
    python squeeze.py                              # -> models/*-<fingerprint>.bin, js/files.js, links in index.html
    python flora.py                                # -> textures/flora.webp
    python ringband.py                             # -> textures/ring.png (needs the reference picture at reference/ref.webp, not in the repository)
