# Transfer: continuing the Media Hues site in a new Claude chat

Written 2027-01-02. The repository is **public**, so this file holds no passwords, tokens or private details. Read it first, then `README.md` and `DESIGN.md`.

## 1. What this is
- The website of **Media Hues**, a marketing agency in Dubai with its own production studio (ads, video, reels, posters, websites, events; English and Arabic; slogan "Colouring Your Growth"). The owner and only decision-maker is **Robin** (GitHub `master-developerr`).
- Repo: `github.com/master-developerr/infinite-garden-walking` (the name is left over from an old experiment). Live site: `https://infinite-garden-walking.vercel.app`, deployed by Vercel from `main`; prepared on 2027-01-02 to run on Hostinger as `https://mediahuesuae.com` (see Hosting in `README.md`) (every pull request also gets a preview).
- The page opens on a 3D astronaut who walks into a desert and calls the headline down letter by letter, then: three numbers, five services, the three founders, work carousel, three film windows, **"From idea to launch"** (six steps on a planet of sand: Brief, Call, Plan, Shoot, Launch, Read), testimonials, brands, questions, footer.
- Stack: plain HTML, CSS and ES modules, **no build step**, three.js r170 and GSAP 3.15 served from `vendor/`, Vercel static hosting. No tests framework.

## 2. How Robin works (rules to keep)
- Robin writes short messages ("push it", "make it working"). "Push it" means merge to `main` and deploy. Otherwise **work on a branch, open a pull request, and merge only when he says so**. Never push to `main` unasked.
- **Do not buy anything or sign up for any service.** Do not put his email or personal details into outside services.
- Report honestly. Everything so far was only ever looked at in **software graphics** (no real GPU), so say "not seen on a real GPU" and never claim frame rates you did not measure.
- Look at your own pictures before saying something works. Keep the existing look (white sky, sand, blue ink, one typeface; `DESIGN.md` is the system).
- **Paused, do not delete, do not put on the live site:** the camel. Robin rejected the camel versions so far ("stuffed toy", "breaded cutlet"); the rule was: show it as plain grey clay and get his approval before anything camel goes on the page. Work is on branch `claude/sand-prints-1798703000` (pull request #9, open, never merge without his approval). Camel files in `main` but unused and not served (`.vercelignore`): `js/camel.js`, `js/ride.js`, `js/ground.js`, `models/camel-7ca4fb71.bin.gz`, `tools/camel*.py`, `tools/bloodshot/camel.blood`. The newer clay and fur preview lives only on the PR #9 branch (see section 7b).

## 3. Map of the code
- `index.html` (all words), `css/site.css`, `css/pages.css` (newer sections), `privacy.html`, `terms.html`, `vercel.json` (headers and a strict content policy), `.vercelignore` (what is **not** served: `tools`, `reference`, `*.md`, paused camel files, `js/globe-planet.js`).
- `js/main.js` starts the opening; `js/desert.js` is the opening scene (sand, astronaut, headline letters; `compose()` is the timeline of his acts: peek, conduct, ta-da); `js/suit.js` is the astronaut (41 bones, collarbones included, inverse-kinematics arms, dual-quaternion skinning, `Suit.pose({yaw, hips, tilt, chest, head, feet, hands})`; arm targets are clamped to human reach); `js/gait.js` the walk cycle curves; `js/mirror.js` visor reflection; `js/after.js` ambient occlusion/grain on strong chips.
- `js/site.js`: page behaviour, scroll stops (`stops()`), stepper, dialogs; `js/showcase.js` + `js/projects.js` (add a project there and cards appear).
- **"From idea to launch" planet** (`js/globe.js`, its own WebGL canvas): the real `Suit`, walked by `js/stride.js`. Since 2027-01-02 (pull request with the scroll-driven walk) **the scroll position is the walk**: `where()` in `js/site.js` is read for every picture, the legs follow from the metres covered, there is no queue and no fixed walking time; tune with `WALK`. Newer, same day: **one scroll walks one whole step** (`js/steer.js` tells gestures apart and carries the page, `stepTo` and `plan` in `js/site.js`), the same in the selected work, and the ripples travel by themselves (`RIPPLE`). Boots are stored as a heel coordinate on the ground so they cannot slide. `js/wind.js` is one shared wind with gusts; `js/globe.js` has the sand layers (ground grains, gust streaks, haze, foreground streaks, dust pool), per-boot contact shadows and the body shadow (body flattened along the sun into a small texture). `js/prints.js` is the footprint height-field simulation on the GPU (angle of repose, wind rounding, `PRINT.LIFE` fill-in). `js/bake.js` bakes sand/weave textures.
- Model pipeline (runs in a plain container, numpy only, about 5 to 6 minutes): `python3 tools/man.py 1.0`, `drape.py`, `skin.py 4096`, `paint.py`, `pack15.py` (writes hashed file names into `js/suit.js`). **`index.html` preloads must then be edited by hand** to the new `models/man-*.bin`, `textures/sheet-s-*.webp`, `textures/high-s-*.webp`. Earth texture: `tools/earth.py`.
- `tools/test/` has the test helpers and a README. `DESIGN.md` ends with the list of numbers to turn to tune the planet.

## 4. Where things stand (main = `51c9037`, Vercel ok)
Merged pull requests: #1 to #8 (site rounds, footprints), #10 (astronaut opening), #11 (landing where he calls the headline down), #12 (lighter first load), #13 (arms with human limits), **#14** (real walking astronaut on the planet instead of 32 flat pictures; armpit model rebuilt; one wind with gusts; sand layers; footprints that fade in about 30 s; boot shadows; living idle). #9 (camel) is open and paused. Robin's last big brief (the 21-section "improve the astronaut and desert animation" text) is implemented except what is listed below.

Not done / known limits:
- On an Intel chip a picture of the planet takes about 14 ms, so a 144 Hz screen shows 36 to 48 a second there; the strong chip shows all 144.
- No backpack motion (the model has no separate pack bone).
- Seen on real graphics chips since 2027-01-02, on Robin's laptop only (Intel UHD and RTX 4050, see "Speed" in `DESIGN.md`), including rapid clicks on the steps. Still never seen on a real phone.
- The targets (the six objects) sink into slopes with a straight cut edge; left as is.
- The menu links were suspected to stop at the wrong section. Checked with real clicks on 2027-01-02: all of them rest exactly where they should.

## 5. Open questions for Robin (ask him, do not guess)
1. Done on 2027-01-02: Robin sent the real clients (NMC, Atlantis The Royal, Emaar, Art Realty, Pagani Residences, Almaeeni Group, PH General Trading) and the full name of the first testimonial. Sharper originals of Atlantis, Emaar and NMC would be welcome.
2. Done on 2027-01-02: the link preview picture `images/share.jpg` shows the scene as it is now.
3. Camel: continue later or drop? (paused, see section 2).
4. (Done 2027-01-02: his copy of the repo on his Windows PC is up to date.)

## 6. Gotchas
- `vercel.json` allows scripts only from `'self'` plus two inline scripts by hash. If an inline script in `index.html` changes, renew its `sha256-` hash or the browser blocks it.
- Hashed model and texture names must agree in `js/suit.js`, `js/desert.js` and the preloads in `index.html`.
- In `js/desert.js` the names `FIRST` and `SPOT` are already taken. In `css/site.css` the class names `.crew`, `.cap`, `.top`, `.now` are already used and `em{display:none}`; new sections go into `css/pages.css`.
- No `//` comments inside the one-line shaders (they comment out the rest of the line). Points drawn in the planet need a `renderOrder` (the ground is transparent and otherwise covers them).
- The scene stops drawing while the hero is off screen; a half-played opening skips to its finished pose when the visitor has scrolled away (`js/site.js`).
- `window.intro` and `window.planetDebug` exist on localhost only.
- Test recipe: `python3 -m http.server 5174 --bind 127.0.0.1` in the repo; headless Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`; wait for `document.documentElement.dataset.scene === 'ready'`; see `tools/test/README.md`. In software graphics the planet takes 100 to 215 s to build. Do not run two browsers at once.
- GitHub from a cloud session: only REST through `gh api` worked (no `gh pr`, no GraphQL). Create a pull request from a JSON file, merge with `PUT .../pulls/N/merge`, check a deploy with `gh api repos/master-developerr/infinite-garden-walking/commits/<sha>/status --jq .state`.

## 7. What is NOT in GitHub (and where it lives)
These are git-ignored on purpose. The new chat will not have them; **ask Robin**, do not try to recreate third-party material.
- `tools/_*` (about 100 working files of the astronaut studio scripts, stills and experiments) and `models/*.npz`, `models/raw/` (cloth and gear sources, about 60 MB): only on Robin's Windows PC (his copy of this repo, in a folder whose name he knows). The astronaut can still be rebuilt from the scripts that **are** in the repo (`tools/man.py` and the rest of the pipeline above); the result looks the same but the file hashes differ. Nothing on the live site depends on the missing files.
- `reference/` (about 1000 reference pictures): third-party photos and renders, so they were never published. Robin has them. For the camel: reference photos came from Wikimedia Commons (for example `Domestic_Dromedary_Merzouga.jpg`) plus a few pictures Robin supplied; a watermarked stock render was used for shape only and must never be fed to an image-to-3D tool.
- The cloud container that did the last rounds (its `/home/user/work/shots` pictures, Blender venv, Bloodshot install) is gone with the session. Bloodshot (`github.com/anomalyco/bloodshot`) and Blender (`bpy`) would have to be installed again for the camel tools.
- Accounts: the new chat's account needs **GitHub access to `master-developerr/infinite-garden-walking`** (write, to push branches and open pull requests) and, if it should check or change deploys, access to Robin's **Vercel** project `infinite-garden-walking`. Without Vercel it can still see the deploy state through the commit status on GitHub.

## 7b. Every asset and where it is
**In the repository (GitHub `main`), served to visitors**

| What | Path | Made by / source |
|---|---|---|
| Astronaut model (skinned mesh, 41 bones) | `models/man-57894d57.bin` (0.4 MB) | built by `tools/man.py`, `drape.py`, `skin.py`, `paint.py`, `pack15.py`; name set in `js/suit.js` line 5 and the preload in `index.html` |
| Astronaut cloth textures (large and small, colour and detail) | `textures/sheet-221eafd4.webp`, `sheet-s-be114095.webp`, `high-02c79b86.webp`, `high-s-d4279f1c.webp` | same pipeline (`paint.py`, `pack15.py`); the `-s-` ones are the small sheets for phones and the planet |
| Earth texture | `textures/earth-1c3162cf.webp`, for phones `earth-s-b753445e.webp` (half the size) | `tools/earth.py` from the public Natural Earth outline `tools/land-50m.json` (`land-110m.json` too) |
| Logo, icons, share picture | `images/logo.svg`, `logo-white.svg`, `logo.png`, `icon.svg`, `icon-48.png`, `icon-180.png`, `images/share.jpg` | logo drawn by `tools/logo.py`; `share.jpg` taken from the scene by `tools/stills.mjs` and `tools/stills.py` |
| Still pictures of the scene | `images/scene/` (away, first, first-square, first-tall, numbers) | `first*` and `numbers` are taken from the running page by `tools/stills.mjs` and `tools/stills.py`; `away.webp` (404 page) came from the studio scripts, which are NOT in GitHub (section 7) |
| Founders | `images/team/*.webp` (3 files) | their own photographs, black and white, cut out |
| Client work | `images/work/*.webp` (cars-on-location, dubai-residences, gourmet-gifting, 6 each) and `images/brand.webp`, `digital.webp`, `events.webp`, `tech.webp`, `video.webp` | the agency's own work pictures; listed in `js/projects.js` |
| Client logos | `images/brands/*.webp` (7 logos) | sent by Robin as real clients; made with `tools/logos.py` |
| Three film windows | `media/road`, `stage`, `studio` as `-1920.mp4`, `-960.mp4`, `-tall.mp4` plus stills `.webp` and `-tall.webp` (12 MB) | Mixkit stock films, Stock Video Free License, items 50639, 4188, 52427 (`README.md`); to be replaced by the agency's own films with the same names |
| Font | `fonts/red-hat-display.woff2` | Red Hat Display, SIL Open Font License |
| Libraries | `vendor/three/build/three.module.min.js` (r170), `vendor/gsap/` (gsap, ScrollTrigger, SplitText 3.15), `vendor/post/` (postprocessing 6.37.8, cut down by `tools/shake.py`, with its LICENSE) | npm packages copied in, no build |
| Camel (paused, not shown) | `models/camel-7ca4fb71.bin.gz`, `js/camel.js`, `js/ride.js`, `js/ground.js`, `tools/camel*.py`, `tools/bloodshot/camel.blood` | the old simple camel ride (PR #7), taken off the home page in PR #10 |

**In GitHub but only on the camel branch `claude/sand-prints-1798703000` (PR #9):** `camel-preview.html`, `js/camel-preview.js`, `models/camel-preview.json` and `.bin` (clay and fur preview with a pacing walk), `tools/camel_loft.py`, `camel_head.py`, `camel_body.py`, `camel_export.py`, `camel_sil.py`, `camel_compare.py`, `camel_refs.md` (which reference photos were used), `tools/bloodshot/camel_clay.blood` (the plain grey clay film). Check out that branch to continue the camel.

**Not in GitHub (lost with the cloud session unless Robin has them):** `tools/_clay/` (213 MB of camel clay renders and the exported loft), the local camel test pages `camel-test.html`, `clay.html`, `camel-shot.mjs`, `clay-shot.mjs`, the screenshots of every round, the Blender (`bpy`) virtualenv and the Bloodshot install.

**On Robin's Windows PC** (his copy of the repo in the folder `E:\MediaHues\ring-meadow`; it is behind and needs `git pull`): the git-ignored `tools/_*` studio scripts, `models/*.npz`, `models/raw/`, and `reference/` (about 1000 third-party reference pictures, never published). `E:\MediaHues\explorer-a7` is only the `.git` of an older experiment.

**In the Claude project's shared folder `/mnt/project-files/`** (visible only inside Robin's Claude project, **not reachable from another account**; ask Robin to download what is needed): `media-hues-handover/HANDOVER.md` (a 2026-12-30 read-only review of this repo, may be out of date), the review pictures of the astronaut work (`media-hues-walk`, `media-hues-walk2`, `media-hues-armpit`, `landing-conduct`, `arms`), `camel-review/` (clay renders v3 to v8 and Bloodshot tests), and folders for four earlier, different website builds (ring, Commons, Presswork, Wingspan) with `media-hues-repo/media-hues.zip`, `media-hues-site`, `media-hues-sync` and the audit, seo and security reports. Those earlier builds are separate from this repo and not needed to continue it.

**Original source links:** Mixkit free stock videos (`mixkit.co`, items 50639, 4188, 52427); Red Hat Display on Google Fonts; Natural Earth land outlines (`naturalearthdata.com`); camel reference photos on Wikimedia Commons (for example `Domestic_Dromedary_Merzouga.jpg`, more in `tools/camel_refs.md` on the camel branch); three.js (`threejs.org`), GSAP (`gsap.com`), postprocessing (`github.com/pmndrs/postprocessing`).

## 8. Paste-ready prompt for the new chat

```
You are continuing work on the Media Hues website for the owner, Robin. Repo: github.com/master-developerr/infinite-garden-walking (public; live at infinite-garden-walking.vercel.app, Vercel deploys main). First read transfer.md (it has a table of every asset and where it lives, including what is not in GitHub), README.md and DESIGN.md in the repo root and follow them. Rules: plain HTML/CSS/ES modules with three.js and GSAP, no build step; work on a branch and open a pull request; merge to main only when Robin says "push it" or deploy; never buy anything or sign up for a service; keep the camel work (branch claude/sand-prints-1798703000, PR #9) paused and off the live site; be honest about what you checked (everything so far was seen only in software graphics, never on a real GPU). Current state: main 51c9037 has the real jointed astronaut walking on the "From idea to launch" planet with wind, gusts, fading footprints and a living idle. Open questions to ask Robin before anything else: are the brand logos real clients, should the link preview picture images/share.jpg be renewed, and what should happen with the camel. Tell me what you understood and what you would do next, then wait for Robin's instruction.
```
