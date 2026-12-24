# Meadowlark Ranch — Development Log 🐴✨

A behind-the-scenes summary of how this game was built: what's in it, what
worked, what fought back, and what still needs love. Written to be readable
even if you're not a programmer.

---

## What this is

A cozy, open-world **3D horse-ranch game** that runs entirely in a web browser
from a single HTML file. It was inspired by the gameplay of *Star Equestrian*
by Foxie Ventures, but every line of code and every piece of art here is
**original and built from scratch** — no assets, models, or code were copied
from that game. The whole point was to make a version with **no ads, no energy
timers, and no paywalls**: everything is earnable just by playing.

It started as a small 2D canvas game, became a 3D Three.js world, and then the
2D version was retired entirely — now everything lives in the one 3D world.

---

## How it's built (the short version)

- **One file does almost everything:** `ranch3d.html` (~4,500 lines) contains
  the entire game — HTML, CSS, and the JavaScript game engine.
- **3D engine:** [Three.js](https://threejs.org) r160, vendored under
  `assets/vendor/three/` so the game can boot without a CDN request.
- **Everything is procedurally generated.** There are almost no image files.
  The grass, bark, water, horse coats, terrain, clouds — all of it is drawn in
  code onto canvases and turned into textures, or sculpted from math.
- **The horses are math, not models.** Each horse is built from "lofted"
  tube/curve geometry (the body and neck are swept shapes) plus blob shapes for
  the head features, assembled and animated joint-by-joint every frame.
- **Your ranch saves automatically** to the browser's `localStorage` under the
  key `starRanchFable_v1`. No account needed.
- **Multiplayer** runs over a free public MQTT message broker
  (`broker.emqx.io`) — players who join the same "club code" share a world,
  see each other ride, chat, and share leaderboards.

`index.html` is just a friendly redirect into `ranch3d.html`.

---

## Features that made it in

**The world (Kestrel Basin)**
- A large rolling open world (~1000×1000 units) with real relief: broad
  ridged hills (~20 units from valley floor to crest), flat-topped bluffs
  with steep rocky cliff faces, a carved river with an arched wooden bridge,
  and the winding **Willowbrook stream** that runs down from the southern
  hills to join it. Ground colour follows the land — rocky greys on steep
  faces, sun-dried grass on high crests, sandy banks along the water.
  Wheat fields, lavender, boulders, and forests dress the meadows.
- Distinct biome zones with their own ground: Coyote Canyon (sand + red mesas),
  Hollowpeak (snow), Barleyfold (farmland), plus the home meadow.
- Snow-capped, craggy mountains on the horizon, drifting clouds, weather
  (rain + rainbows), birds, and ambient sound.
- A **full day/night cycle**: dawn, noon, golden hour, dusk, and a moonlit
  starry night — with sky-matched fog, a real moon, cottage windows and arena
  floodlights that switch on at dusk, and **fireflies** that come out after dark
  (birds and butterflies roost for the night).
- **Living ambient wildlife**: butterflies that actually forage — flying
  flower-clump to flower-clump, stopping to sip — and river fish that leap
  with a splash ring when you ride near the water.
- **Procedural blob critters** (seamless SDF bodies): bunnies, deer, sheep,
  chickens, ducks, and bluebirds live across Kestrel Basin. Each species is ~15
  lines of JSON; its primitive shapes are fused into ONE seamless mesh by
  shrink-wrapping an icosphere onto a smooth-min SDF (blended vertex colours,
  SDF-gradient normals — no visible seams). One gait system animates
  4-legged walks, 2-legged waddles, bunny hops, duck floating, and bird
  flight; they wander, graze, blink, wag tails, flee from galloping riders,
  and sleep at night (deer stay out through dusk).
- A fenced **Home Pasture** where your whole herd grazes and wanders (unlimited
  horses).

**Riding & movement**
- Full third-person riding: walk, trot, gallop, jump, with smoothed motion,
  banking into turns, terrain-following pitch, and dust kick-up.
- Realistic-feel jumping (early versions felt like the moon — see below).
- **Pegasus flight:** a real sustained flight mode — take off, hold to climb,
  release to hover at altitude, dive to land. Wings flap and the horse banks
  and pitches.
- Collision detection against barns, fences, rocks (fences are jumpable).
- A mini-map and a **fast-travel** menu to hop between zones.

**Your horses**
- A detailed, hand-tuned procedural horse model with mane, tail, ears, bridle,
  saddle, and per-breed coat colors.
- Real breeds (Quarter Horse, Friesian, Appaloosa, Andalusian, etc.), plus
  draft breeds (**Shire & Clydesdale** with feathered legs).
- **Fantasy breeds** with glowing magical coats and special abilities:
  Celestial Unicorn (galaxy coat), Ember Runner (fire, *Swift*), Frost Stallion
  (ice, *Leap*), Aurora Pegasus & Phoenix (winged flight), Shadow Mare.
  Abilities actually change gameplay (faster gallop / higher jump / flight).
- Foals that **gambol around, follow you**, and **grow up** over real time.
- **Wings (and coats) are now hereditary** — breed a winged horse and the foal
  reliably inherits wings, generation after generation, even across club
  breeding with friends.

**Pets** 🐾
- Adopt a Puppy, Fox Kit, Kitten, or Bunny from the shop. Your active pet
  trots along beside you everywhere, legs scampering and tail wagging.

**Care & progression**
- Feed / water / groom / pet your horse; needs decay gently over real time
  (even while away) and care builds bond ❤️ and XP.
- A live **status card** with need bars and one-tap quick-care buttons.
- **Stable** panel to view, rename, switch which horse you ride, and pick which
  foal/pet follows you.
- **Daily quests**, an **achievements** system, a **login streak**, a
  **Trail Pass** with tiered rewards, daily **photo competitions**, mystery
  packages, and a golden turtle.
- **Daily golden horseshoe hunt:** 10 horseshoes hide in new spots every day
  (they glint on the minimap when you ride close); find them all for a gem
  bonus. **Wildlife photography:** snap deer, bunnies, ducks & co. with the
  camera for coins, daily quests, and an achievement.
- **Mythic stardust trails:** fantasy-coat horses (fire, galaxy, ice, aurora,
  shadow) stream matching sparkles when they gallop or fly.

**Events & competition**
- Show-jumping courses and cross-country flag-gate races that loop out across
  the world and back to the arena, with trophies, star ratings, prize money,
  and training XP.
- Lots of **leaderboards** (distance, jumps, trophies, etc.) with milestone
  rewards.

**Shop & breeding**
- Shop tabs for Horses, **Pets**, Food, Tack (saddle colors), Breeding, and
  rider Outfit customization.
- Breed two of your own horses, or **breed with a club mate's horse** — foals
  blend both parents' coats.

**Multiplayer & social**
- Real-time shared worlds via club codes; see other riders, **chat** with
  emotes and speech bubbles, a friends system, and **viewable player profiles**
  with their club records.
- **Friend invites:** one button copies an invite link — anyone who opens it
  rides straight into your club (the `?club=CODE` URL auto-joins).
- Change your rider name; everyone shows their own name.

**UI polish**
- A consistent, rounded, glassy HUD with blur, hover/press animations, badges
  on actionable buttons, and animated panels.

---

## What worked well

- **Single-file, no-build approach.** Being able to just open the file (or
  serve it locally) made iteration extremely fast and the game trivially
  shareable. No dependencies to break.
- **Procedural generation** kept the whole game to a few hundred KB with no
  asset pipeline, and made things like recoloring coats or biomes easy.
- **localStorage saving** "just works" and survives reloads — your herd is
  always waiting.
- **MQTT for multiplayer** turned out to be a surprisingly clean way to get
  real shared worlds and even shared leaderboards (using "retained" messages)
  with zero backend to host.
- The **realism look-development pass** (atmosphere, lighting, color grading,
  matte coats, real sky) made the single biggest jump in how the game *feels*,
  far more than any individual model change.

---

## What didn't work the first time (the honest part)

Game feel is hard, and a lot of this was iterative. The notable battles:

- **The horse's head.** This took many rounds. Early heads were a "spike"
  buried in the neck, then a giant flat "blade" face. The fix was rebuilding
  the neck-to-muzzle as one continuous swept curve and then compressing the
  face proportions — plus discovering that an idle animation was also forcing
  the head to an old hard-coded angle.
- **"Moon jumping."** The first jump physics floated for ~0.7s like low
  gravity. Fixed by retuning launch velocity and using different rise vs. fall
  gravity, plus a landing impact (dust, dip, sound).
- **The NaN "poison" bug.** A smoothing line referenced its own previous value;
  once it ever became `NaN`, it stayed `NaN` forever and silently corrupted the
  reins and rotations. Fixed by guarding every smoothed value with a finite
  check. (Diagnosed by walking the 3D scene graph to find which objects had
  `NaN` positions.)
- **Upside-down roofs.** A sign error flipped the cottage and barn roofs into
  V-shaped valleys instead of gables. Required rebuilding the roof slabs.
- **The Pegasus that wouldn't land.** Flight altitude used `flyAlt || 6`, and
  because `0` is "falsy" in JavaScript, the moment altitude hit exactly zero it
  snapped back up to 6 — so the horse bounced instead of landing. Classic
  zero-is-falsy trap; fixed with an explicit type check.
- **"Everything looks fake / cartoonish."** The first looks were oversaturated
  and washed out by a beige fog. The fix wasn't one thing — it was a combined
  pass: sky-matched atmospheric fog, a real blue sky gradient, warmer key light
  + cooler fill, desaturated natural greens, softened ground tiling, and matte
  (non-plastic) horse coats.
- **Stale browser cache.** The local server sends no cache headers, so the
  browser kept serving an old copy of the file and "new" features looked
  missing. Worked around by always reloading with a `?fresh=N` cache-buster.
- **Edits drifting between sessions.** Because an automated improvement loop
  edits the file continuously, exact code anchors would shift between turns.
  The lesson, applied repeatedly: always re-search for the exact text right
  before editing.

---

## Known limitations & what still needs improving

**Visuals**
- ~~Trees are low-poly / billboard-ish~~ **Fixed:** oaks, birches, blossoms,
  and pines are now real branching trees — Weber–Penn parametric skeletons
  (adapted from [SeedThree](https://github.com/SkyeShark/SeedThree), MIT)
  meshed as tapered cylinders with individually placed, wind-swaying leaf
  cards and alpha-tested leaf shadows, generated at boot and instanced.
- **Grass** blades can read as flat "cardboard" cutouts at some angles, and the
  bright green doesn't always match the more muted ground.
- **Horses are stylized, not photoreal.** The body is smooth and lacks real
  muscle definition, fur shading, and finer leg/hoof detail. Faces are much
  better than they were but still simple.
- Distant mountains are intentionally hazy (aerial perspective) but can look a
  little flat depending on sun position.
- No screen-space ambient occlusion or contact shadows beyond a simple blob,
  so objects can feel slightly "floaty."

**Systems & gameplay**
- **Pets** are cosmetic companions only — they don't yet have abilities,
  feeding/care, or variety beyond four types, and only one follows at a time.
- **Abilities** are currently simple stat tweaks (speed/jump/flight/glow);
  there's room for flashier effects (particle trails, dashes, ground effects).
- **Club breeding** can only see a remote horse's wings and coat (those are
  broadcast); other genetics (horn, exact stats) aren't fully shared.
- **Sound** is all synthesized beeps/tones — there's no real recorded music or
  rich SFX.
- **Events/quests** could use more variety and longer story content.

**Technical / infrastructure**
- **Saves are local-only.** Your ranch is tied to this browser on this computer
  — there's no cloud sync or account, so clearing browser data loses progress
  and you can't continue on another device.
- **Multiplayer uses a free public broker** with no authentication. It's great
  for playing with friends, but: anyone could in principle join a club code,
  leaderboards are trust-based (no anti-cheat), and the broker could rate-limit
  or go down. A proper backend would be needed for anything serious.
- **Performance:** a 🎚️ graphics-quality button (High/Medium/Low) now scales
  pixel ratio, shadow-map size, bloom, grass density, and cloud count — but
  there's still no true level-of-detail system for distant objects.
- **Mobile** has on-screen touch controls but the layout and performance aren't
  specifically tuned for small screens.
- **Accessibility:** no colorblind options, remappable keys, text scaling, or
  reduced-motion mode.
- It's **one enormous file**, which is convenient but hard to navigate and test
  in pieces. There are no automated tests — verification is done by running the
  game and looking at it.

---

## How to run it

1. Open `ranch3d.html` directly in a modern browser, **or** serve the folder:
   ```
   python3 -m http.server 8431
   ```
   then visit `http://localhost:8431/ranch3d.html`.
2. Your ranch auto-saves in the browser. To play with a friend, both join the
   same **club code** in the Club menu.

**Controls:** W/↑ ride · A/D steer · Shift gallop · Space jump (hold to fly on a
Pegasus) · drag to orbit the camera · 📷 for photos · or use the on-screen
buttons on touch devices.

---

## The start, and the last step before a ship

**Before every ship, after the last merge, run `node tools/make-ship-files.mjs` and commit what it writes.** It needs
esbuild (`npm ci --prefix mobile`, or `ESBUILD=/path/to/node_modules/esbuild`). `node tools/test-ship-files.mjs` fails
as long as it was forgotten. When `files.json` or `start/` collide in a merge, take either side and run it again.

- **`start/`** is the game's code in one pack. The page asks for the pack that carries the hash of its own import
  map and game code; when there is none it loads the single files as before. So a forgotten pack makes the start slower
  after a change of `ranch3d.html`. **But when only modules changed and the page did not, the old pack still fits its
  name and players would run the old code.** That is the case the test is there for. On `http://` (all helpers on
  localhost) the single files are used; add `?pack` to try the pack there.
- **`files.json`** says which content each file of this build has. `sw.js` always asks the network for the page and for
  this list, and answers every other file from its cache when the content is already there. After an update a returning
  player downloads only what changed. When page and list do not belong together it asks the network, as before. A file
  that arrives with another content than the list says is not kept. Try it on localhost with `?keep`.
- **Behind the loading picture** (`assets/quiet-start.mjs`) the game takes four steps a second and draws only a frame
  that starts shader programs. What the player waits for is written down in `tools/test-start-waits.mjs`; it fails when
  something new is added to that list. New things should come in behind the curtain, in small steps.

## Rough roadmap ideas

- Fuller, more natural trees and denser, better-matched grass.
- More muscle/shading detail on the horse models.
- Particle trails and showier effects for fantasy abilities.
- Pet variety, pet care, and pet perks.
- A graphics-quality / settings menu and LOD for performance.
- Optional cloud save / cross-device continue.
- More story, quests, and event types; richer audio.

---

*Built collaboratively with Claude (Anthropic). All game code and art are
original; the game is inspired by, but contains no assets from, Star Equestrian.*

## Feature modules

Sixteen feature packages plug into `ranch3d.html` through one context object, `G`. The
full contract (what `G` exposes, every hook, how to add a panel, a tab, a save field, an
event, a quest, a daily, an achievement, a fast-travel stop, a region, a collectible, a club
message) is written at the top of `assets/features/index.js` and is meant to be read in two
minutes. The short version:

- **One file per package** in `assets/features/<pkg>.js`, exporting `id` and `install(G)`.
  `index.js` imports all sixteen and exports `FEATURES`; a package never edits `index.js`.
- **Nothing at import time.** Imports are hoisted above every const in the game. All work
  happens inside `install(G)`, which `installFeatures()` calls once, immediately before
  `const MERGE_STATS=mergeStatics();` (that line is load-bearing for the QA scripts — never
  reword it). By then every const and let in the module exists.
- **Hooks, not edits.** `G.on('tick',fn)`, `G.on('ride',fn)`, `G.on('key',fn)`, `'camera'`,
  `'netPos'`, `'remote'`, `'chat'`, `'message'`, `'wallet'`, `'courseFinish'`, `'ribbons'`,
  `'careAct'`, `'dlg'`, `'seasonRoll'`, `'weekRoll'`, `'grantHorse'`, `'foal'`, `'boot'`,
  `'state'`, `'interval30'`, `'dailyEvt'` and the rest are each ONE inserted line in the
  game; packages register against them. `G.run` returns the first truthy result, so a hook
  can swallow a key or a message by returning `true`.
- **Multipliers, not edits.** `G.addMul('xp'|'coin'|'gem'|'stamDrain'|…, fn)` adds a factor;
  `addCoins`, `addXp3D` and the stamina code multiply everything registered. VIP and the
  ranch level are already factors.
- **Panels and dock buttons** come from `G.ui.panel({...})`; tabs on existing panels from
  `G.ui.shopTab/questTab/lbTab/buildTab`; extra rows in existing renderers from the section
  registries (`careSection`, `stableRow`, `eventCard`, `onlineSection`, …). Buttons carry
  `data-fx="name:arg"` and dispatch to `G.ui.action('name', fn)`.
- **Lamps, fires and glows** come from `G.lampLight.lamp(color,intensity,distance,decay)`,
  never from a light added to the scene. Every lit surface is compiled for an exact number
  of lights; one more or less freezes the picture for seconds. `tools/test-lamp-light.mjs`
  fails on a light made anywhere else.
- **Save fields** come from `G.save.ensure(fn)` / `G.save.ensureHorse(fn)` (cheap `||`
  guards; they run on every read and write). `ensureCore` already provides the shared ones
  (`pid`, `dust`, `inbox`, `btok`, `tokens`, `doors`, `flags`, `mig`, `friends{}`, `rider`,
  `keymap`, `a11y`, `story{idx,prog,v}` and the per-horse `traits/variant/blood/hair/acc/fx/
  sex/bondDay/trait/lineage`).
- **Horses** are created only through `G.horse.grantHorse(s,breedKey,opts)` and
  `G.horse.makeFoal(s,a,b,opts)`; whether a breed is offered in the shop, the market or the
  Summoning Stall is `G.horse.breedAvailable(b,ctx)` (story horses are never offered).
- **The rule about the boot pass:** everything the offline-decay / daily-gift pass reads
  (the block that starts `const sec=Math.min(24*3600,…` just under the save load) must be
  declared ABOVE it. A `const` declared further down is a ReferenceError at that point and
  the engine fails to load for a returning player. The scaffold's own registries live above
  `let save=null` for exactly this reason.
- **Verify headlessly:** `tools/qa-features.cjs` boots `?qa=features`, waits for
  `graphics.horseReady`, asserts `window.__features` (that is `G`), checks every package
  installed and exercises the registries. Each package ships a `tools/qa-<pkg>.cjs` of the
  same shape; run it with `QA_URL=http://127.0.0.1:8431 NODE_PATH=$(npm root -g) node
  tools/qa-<pkg>.cjs` against `python3 tools/serve-preview.py`. Always also run
  `node --check` on the extracted module: the loader swallows syntax errors silently.
