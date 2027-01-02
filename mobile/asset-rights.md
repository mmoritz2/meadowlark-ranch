# Who made what, and may it be sold

State of 25 December 2026. Made by listing every file the game fetched in a long session (start, all pages, mounts,
menus) and reading the credit file beside each. It is a working list, not legal advice: an adult has to go through
it before a release. The gate `runtimeAssetRightsCleared` stays false until then.

## May be sold, credit where asked

| What | From | Licence | Credit file |
| --- | --- | --- | --- |
| All horses, foals, the red, green and silver dragon | Animal Animator, changed by us | CC BY 4.0 (page says "Generated with AI") | `assets/models/akhal`, `assets/models/dragon-look` |
| European Dragon and the dragons that share its body | see its credit file | CC BY 4.0 | `assets/models/horse-imports/ATTRIBUTION.md` |
| Player's rider | Blender Studio, Quaternius and others | CC BY 4.0, CC0 | `assets/models/rider/*LICENSE.txt`, `*provenance*.json` |
| Residents, also far away | Microsoft Rocketbox | MIT | `assets/models/residents`, `assets/models/npc-distance` |
| Pets | several makers | CC BY 4.0, one CC BY 3.0, one CC0 | `assets/models/pets/ATTRIBUTION.md` |
| Trees, plants, rocks, props, most ground and building pictures, sky | Poly Haven, ambientCG, Quaternius | CC0 | the README beside each |
| Letterboxes, signs and bench of Letter Day | shapes and pictures ours; four scans (Wood Peeling Paint Weathered, Green Metal Rust, Rusty Metal 04, Weathered Planks) from Poly Haven | CC0 | `tools/bake-letter-day.py` |
| Parcels, board and page pictures of The Tall Post and The Mill Run; sacks, mill, buckets, barrel, gate, bales and ropes of The Mill Run | shapes and pictures ours; two scans (Paper005, Wicker010A) from ambientCG | CC0 | `tools/bake-ride-days.py` |
| Page picture, nine portraits, ring and rope of Steady Now | drawn and photographed in our own game (people Microsoft Rocketbox MIT, horse body Akhal-Teke CC BY 4.0) | see the rows of the people and the horses | `assets/ride-days/faces.webp`, `steady-now.webp`, `steady-rope.js` |
| Tunes, instruments, ribbon, flower boxes and page pictures of the show day | tunes written and instruments computed by our own code (no recordings, no samples); boxes ours on the two ambientCG scans above; pictures taken in our own game | ours, CC0 | `assets/show-day/tunes.mjs`, `band.mjs`, `stage.js` |
| Stickers, signs, frames and film looks of the photo studio | drawn by our own code (Path2D, shaders), nothing taken from elsewhere; the pictures are taken in our own game | ours | `assets/photo-studio/stickers.mjs`, `look.js`, `soft.js` |
| Fifteen photographed skies (fair, evening, afterglow, rain, storm), made from 4k sky photographs | Poly Haven (Greg Zaal, Jarod Guest, Dimitrios Savva, Sergej Majboroda) | CC0 | `assets/textures/sky/LICENSE.txt`, made by `tools/skies/bake.py` |
| Rain, snow, mist, breath, lightning and rainbow; the sounds of rain, wind and thunder | made by our own code (shaders, noise from a small number generator), nothing taken from elsewhere | ours | `assets/weather/`, `assets/rain-streaks.js`, `assets/pastoral-sky.js` |
| The five tall stones, the slabs, the old clock, its pictures and its bells (the Shadow Clock) | shapes grown and pictures cut by our own code; the rock on them is our own reading of the Poly Haven rock scan already in the valley; bells and grinding stone computed, no recordings | ours, CC0 | `tools/shadow-clock/bake.mjs`, `assets/shadow-clock/` |
| The old mine: its rock, dripstone, crystals, lake, glow-worms, lanterns, tramway, the knoll with the round stone, the painted horses and every sound in it | grown, drawn and computed by our own code; the rock on it is the Poly Haven rock scan already in the valley, the timber is made from the Poly Haven scan “Coated Pine”; the painted horses are drawn after the ranch’s own Akhal-Teke body (credited above); no recordings | ours; Poly Haven scans CC0 | `tools/mine/`, `assets/mine/`, `assets/models/mine/`, `assets/textures/mine/` |
| Hob’s old maps: the eight drawings, the three stones, the hole, the flying earth, the coins, the rolled map and every sound | the drawings are made by our own script from pictures of our own valley; shapes and sounds are computed by our own code; the earth is the Poly Haven scan “Forest Ground 04”, the stone the Poly Haven rock scan already in the valley; the chest is the ranch’s own | ours; Poly Haven scans CC0 | `tools/old-maps/`, `assets/old-maps/`, `assets/textures/old-maps/` |
| The rider’s fifteen grown hairstyles (braids, buns, open hair, curls), how they swing, and their little pictures | grown by our own scripts on the head of the rider “Rain” (Blender Studio, CC BY 4.0, credited above), nothing taken from elsewhere; drawn with the hair of that rider | ours, on a CC BY 4.0 figure | `tools/rider-hair/`, `assets/rider-locks.mjs`, `assets/models/rider/locks/`, `assets/textures/rider-hair/` |
| The rider’s freckles, sixteen face paints and plasters | drawn stroke by stroke by our own code (`assets/rider-face-paint.mjs`), nothing taken from elsewhere | ours | `assets/rider-face-look.mjs` |
| The rider’s trousers, boots and gloves: cloth patterns, seams, fringes | drawn by our own code (`assets/rider-mix.mjs`), nothing taken from elsewhere | ours | on the rider’s existing clothes meshes |
| The rider’s twenty-eight gestures, the little guitar and the telephone; pictures of the gestures and of the horse’s tricks | poses, models and pictures made by our own code (`assets/rider-gestures.mjs`, `assets/rider-gesture-play.js`, `tools/rider-gestures`) | ours | pictures show the game’s own rider and horse (their rows above) |
| `assets/rider-road/*`, `assets/features/rider-road.js` | The rider's level: page, drawings, weathervane, flag, statues | Our own code and drawings. The outline of the galloping horse (`runner.mjs`, made by `tools/rider-road/runner.py`) and the statues are shapes of the game's horse, which is based on the CC BY 4.0 Akhal-Teke named above; its credit covers them. |
| The birds of the ranch yard: red hen, Light Sussex hen | modelled, painted feather by feather and animated by our own code (`tools/yard-birds/hen.py`, `rig.py`), nothing taken from elsewhere | ours | `assets/models/pets/ATTRIBUTION.md` |
| The drake and the mother duck of the ranch yard | scan “Redhead Duck” of the Carnegie Museum of Natural History (Innovation Studio), changed by us | CC BY 4.0 | `assets/models/pets/redhead.provenance.json` |
| The swans and geese of Loon Lake | scans “Tundra Swan” and “Canada Goose” of the Carnegie Museum of Natural History (Innovation Studio), changed by us | CC BY 4.0 | `assets/models/pets/ATTRIBUTION.md`, `manifest.json` |
| Animal homes, garden beds and their pictures | shapes ours, photographed in our own game | ours | `assets/yard/`, `assets/ranch-pieces.webp` |
| Marta’s kettle and the nine herbs: pot, spoon, board, leaves | scans Brass Pot 02, Wooden Spoon, Wooden Cutting Board, Sorrel, Nettle Plant, Periwinkle Plant, Wild Rooibos Bush, Celandine 01 and Shrub 02 from Poly Haven, cut, recoloured and put together by our own code (`tools/kettle`) | CC0 | `assets/models/kettle/kettle.glb`, `assets/textures/kettle/leaves.webp` |
| The kitchen book, the bottles, the honey jar, the brew, steam and every sound of the kettle | drawn, photographed in our own game and computed by our own code (`assets/kettle`, `tools/kettle/pictures.cjs`) | ours | - |
| Saddles, clothes, wings, scales, coats, manes, movements, buildings | ours | - | - |

## Not in a game that earns money

| What | Why | State |
| --- | --- | --- |
| Black Dragon by 3DHaupt (Black, Storm, Duskscale, Elder, Polaris) | CC BY-NC, NoAI | still in the free web game; **not in the app**: its copy is made with `USE_RESTRICTED_BLACK_DRAGON=false`, and the files stay out |
| Horse by WildMesh 3D and everything made from it: `horse-imports/wildmesh-*`, `native-roster`, `horse-motions`, `horse-look` | CC BY-NC | **out of the game since 25 December**: no page loads a file or a line of its code any more, only tests do (`tools/old-horse.mjs`); **not in the app** |
| The rooms inside the ranch houses: furniture, lamps, frames and small things; walls, floors, fabrics | about 70 scans of furniture and 20 surfaces from Poly Haven, made smaller by our own scripts; the rugs, the papered walls, the curtains, the fireplace and the soft shadows on the floor are drawn or worked out by our own code; the photographs in the frames are of our own horses; sounds are computed | CC0 / ours | `tools/house/pack.py`, `tools/house/surfaces.py`, `tools/house/papers.py`, `tools/house/contact.py` |

The app copy is checked while it is packed: `mobile/runtime-assets.json` names what stays out ("MAY NOT BE SOLD",
"NOT ALLOWED IN EVERY COUNTRY"), and `scripts/stage.mjs` stops if the app's code still names one of these makers. A new file by somebody else is not recognised: check its licence by hand.

## To be looked at by an adult, or replaced

- Models made with Hunyuan3D 2 (`assets/models/*_textured.glb`, `horse_*_rigged.glb`): the licence (section 5(c)) does not allow its
  results in the European Union, the United Kingdom and South Korea. The app leaves them all out.
- European Dragon: the page (uploader Regina Cachoa) says CC BY 4.0, the file itself names Nonexistent 101 as its author, also with CC BY 4.0.
  Ask the uploader before a release whether both are the same maker.
- `assets/textures/waterfall/cascade-foam-v1.png` and `.webp` (the same picture, smaller): the foam in our waterfalls, made with the
  picture tool built into the coding app that wrote the falls (prompt beside it). It is only a grey density pattern, no picture anybody
  would recognise. Read that tool's terms before a release.
- `assets/arrival/1.webp` to `6.webp` (loading screen): photographs of our own running game, taken 24 December 2026. No dragon or horse with a non-commercial licence is in them.
- `assets/models/rider/connected/boots-*.json`: the shaft is ours, where the foot came from is not written down.
