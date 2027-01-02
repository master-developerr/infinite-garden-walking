# Media Hues – website

The site of Media Hues, a Dubai marketing agency with a production studio inside. It opens on an astronaut who
walks into a desert and calls the words "Colouring your growth" down from the sky letter by letter with his hand, drawn live in the browser with three.js and GSAP. Plain HTML, CSS and JavaScript, no build step.

## Open it

Any small web server works, for example from this folder:

    python -m http.server 5174 --bind 127.0.0.1

Then open http://localhost:5174. Opening `index.html` by double-click does not work: browsers block modules and models from files.

- Scrolling: the scene drifts a little slower than the page. Pointer, or tilting a phone: slight parallax.
- Small graphics chips and phones get smaller sheets and a lower resolution automatically.
- With "reduce motion" switched on, the scene is one still picture.

## The page, from top to bottom

Loading: the bars of the logo fill up · the desert and the headline · the camera comes close: three numbers counted in dots · the camera goes round: five services as cards, the astronaut behind them ·
the three founders on white cards · selected work as a row of cards ·
three full-screen films in parallax, each drifting far behind its moving window · from idea to launch, over a planet of sand · in their words · the brands · questions · a low footer.
On wide screens one scroll is one section. In the selected work one scroll is one project or film; in "From idea to launch" one scroll walks the astronaut a whole step. A move that has begun is always finished; another scroll sends it further.

The look follows one system, written down in `DESIGN.md`: one desert, one astronaut: a white sky, sand, blue ink, one typeface, and one range of colour from pink to blue (no orange).

- All words are in `index.html`, `privacy.html` and `terms.html`. Look and sizes: `css/site.css`, and `css/pages.css` for people, work, steps, quotes, brands and questions. Header glass, scroll stories, films and pop-ups: `js/site.js`.
- **Own films:** replace `media/<name>-1920.mp4` (large screens), `-960.mp4` (small ones), `-tall.mp4` (upright phones, 760 x 1080) and the stills `<name>.webp` and `<name>-tall.webp`. The ones here are from Mixkit under its Stock Video Free License (items 50639, 4188 and 52427), which allows commercial use.
- **The brief** opens the visitor's own mail program, addressed to hello@mediahues.com. To send it straight from the page, post the form to a form service in the `submit` handler of `js/site.js`.
- **Selected work:** add a project to the list in `js/projects.js`; card, counter and pop-up are made from it.
- **The planet** (`js/globe.js`): the page says which of the six steps he should go to, and the astronaut walks there by himself, as a person in a heavy suit would. `STEP` is the angle from one thing to the next, `MAKE` builds the six objects. He is the real jointed body of the opening (`js/suit.js`), walked by `js/stride.js` with the measures of `js/gait.js`: steps of at most 0.74 m, 140 a minute at most, every boot on the ground stays where it landed. http://localhost:5174/?walk shows what his body does. The numbers to tune it are listed at the end of `DESIGN.md`.
- **The logo** is drawn by `tools/logo.py` and pasted as a small drawing into the pages.
- **Numbers:** change the text and both `data-n` in `index.html`; `js/dots.js` draws as many dots.
- **The people:** `images/team/<name>.webp`, black and white, cut out, about 830 px high.
- **Search and sharing:** `robots.txt`, `sitemap.xml`, `llms.txt`, the page head and `images/share.jpg`. All carry the address `mediahuesuae.com`, as do the three pages and `.htaccess`.
- **Hosting:** `.htaccess` holds the rules for Hostinger (Git deploy of `main` into `public_html`): security and cache headers, the 404 page, one address without www, where the pages of the old site went, and what is not for visitors (tools, notes, paused camel). `vercel.json` and `.vercelignore` say the same to Vercel: change both. The small `.htaccess` files in the folders only set how long browsers keep them. A file put into `public_html` by hand may be deleted by the next deploy.
- **Security:** `vercel.json` and `.htaccess` send a strict content policy. The two scripts written into `index.html` are allowed by their fingerprint: after changing one of them, its `sha256-` value in both must be renewed, or the browser will refuse it (its console prints the new value).
- **The performance:** the times are in `compose` in `js/desert.js`; `LANDED` in `js/site.js` is the moment the text around the headline appears.
- **After changing anything in `js/` or `css/`:** run `python tools/stamp.py`. It gives each file an address that changes with its content, so nobody runs an old script inside a new page, and renews the fingerprint of the import map.
- New version of a library, model or texture: give the file a new name. Browsers keep `vendor/`, `models/`, `textures/` and `fonts/` for a year.
- Scroll animation: GSAP 3.15 with ScrollTrigger and SplitText, served from `vendor/gsap/`.
- Fonts: Red Hat Display, SIL Open Font License, served from `fonts/`.

## Loading and speed

The page shows its loading screen until the desert is ready, at most 9 seconds; after that, or where the scene cannot run,
a still picture stands in (`images/scene/first*.webp`). The opening needs about 2.5 MB in all; Drawing stops while the scene is out of
sight, and the resolution steps down by itself if a device cannot keep up. `vercel.json` lets browsers keep models, textures, fonts
and three.js for a year, so a changed texture or three.js version needs a new file name. Models get one by themselves.

## What is where

| File | What it does |
| --- | --- |
| `js/site.js` | header glass, one scroll one section, the steps, films, pop-ups, the brief |
| `js/steer.js` | what counts as one scroll, and the movement that follows it |
| `js/showcase.js`, `js/projects.js` | the cards of the selected work, and the list they are made from |
| `js/pages.js` | founders coming up, the pale words behind the sections |
| `js/dots.js` | the dots of the numbers |
| `js/main.js` | the picture behind the opening: the canvas, loading, parallax, automatic resolution |
| `js/desert.js` | dunes, light, planet, the performance and the camera |
| `js/suit.js` | the astronaut on 41 bones, woven cloth, gold mirroring visor and badge |
| `js/letters.js` | the headline |
| `js/bake.js` | sand, cloth weave and the desert that the visor mirrors, made while loading |
| `js/light.js` | paper colour and mist |
| `js/mirror.js` | what the visor sees close by |
| `js/after.js` | ambient occlusion and grain, strong graphics chips only |
| `js/fx.js`, `js/dev.js` | a switch and a strength for every effect; panel at http://localhost:5174/?dev |
| `js/walk.js` | what page and scene tell each other |
| `js/unpack.js` | rebuilds the packed suit in a background thread |
| `js/globe.js` | the planet of "From idea to launch" |
| `js/stride.js`, `js/gait.js` | how the astronaut walks and waits |
| `js/walkdev.js` | looks inside the walk, only on this computer with ?walk |
| `js/wind.js`, `js/prints.js` | the wind and the footprints on the planet |
| `js/camel.js`, `js/ride.js`, `js/ground.js`, `js/globe-planet.js` | an earlier opening and an earlier planet, not used by the page |

How the parts are made and rebuilt is written in `DESIGN.md` under "The desert".
